from dataclasses import asdict
from datetime import date
from decimal import Decimal, ROUND_HALF_UP

from sqlalchemy import extract, func, or_
from sqlalchemy.orm import Session

from app.models.expense import Expense
from app.models.project import Project
from app.models.risk import Risk
from app.models.task import Task
from app.schemas.analytics import (
    CountDistribution,
    EVMAnalytics,
    ExpenseAnalytics,
    ExpenseCategoryAnalytics,
    EVMMetricsResponse,
    MonthlyExpenseAnalytics,
    ProjectAnalyticsOverview,
    ProjectAnalyticsResponse,
    RiskAnalytics,
    RiskProbabilityAnalytics,
    TaskAnalytics,
)
from app.services.evm import EVM_ASSUMPTIONS, EVM_LIMITATIONS, calculate_evm_metrics


MONEY_QUANTUM = Decimal("0.01")
PERCENTAGE_QUANTUM = Decimal("0.01")
NON_ACTIVE_TASK_STATUSES = ("completed", "cancelled")


def _money(value: Decimal | None) -> Decimal:
    if value is None:
        return Decimal("0.00")
    return value.quantize(MONEY_QUANTUM, rounding=ROUND_HALF_UP)


def _percentage(numerator: Decimal, denominator: Decimal) -> Decimal:
    return (numerator * Decimal("100") / denominator).quantize(
        PERCENTAGE_QUANTUM,
        rounding=ROUND_HALF_UP,
    )


def _count_distribution(rows) -> list[CountDistribution]:
    return [
        CountDistribution(value=value, count=count)
        for value, count in sorted(
            rows,
            key=lambda row: (row[0] is not None, row[0] or ""),
        )
    ]


def build_project_analytics(
    db: Session,
    project: Project,
    *,
    as_of: date | None = None,
) -> ProjectAnalyticsResponse:
    """Aggregate one project using a fixed number of project-scoped queries."""
    as_of = as_of or date.today()

    task_status_rows = (
        db.query(Task.status, func.count(Task.id))
        .filter(Task.project_id == project.id)
        .group_by(Task.status)
        .all()
    )
    task_priority_rows = (
        db.query(Task.priority, func.count(Task.id))
        .filter(Task.project_id == project.id)
        .group_by(Task.priority)
        .all()
    )
    task_status_counts = {status: count for status, count in task_status_rows}
    total_tasks = sum(task_status_counts.values())
    overdue_tasks = (
        db.query(func.count(Task.id))
        .filter(
            Task.project_id == project.id,
            Task.due_date < as_of,
            or_(Task.status.is_(None), Task.status.notin_(NON_ACTIVE_TASK_STATUSES)),
        )
        .scalar()
        or 0
    )

    expense_category_rows = (
        db.query(
            Expense.category,
            func.count(Expense.id),
            func.sum(Expense.amount),
        )
        .filter(Expense.project_id == project.id)
        .group_by(Expense.category)
        .all()
    )
    expense_month_rows = (
        db.query(
            extract("year", Expense.expense_date),
            extract("month", Expense.expense_date),
            func.count(Expense.id),
            func.sum(Expense.amount),
        )
        .filter(Expense.project_id == project.id)
        .group_by(
            extract("year", Expense.expense_date),
            extract("month", Expense.expense_date),
        )
        .order_by(
            extract("year", Expense.expense_date),
            extract("month", Expense.expense_date),
        )
        .all()
    )

    risk_status_rows = (
        db.query(Risk.status, func.count(Risk.id))
        .filter(Risk.project_id == project.id)
        .group_by(Risk.status)
        .all()
    )
    risk_impact_rows = (
        db.query(Risk.impact, func.count(Risk.id))
        .filter(Risk.project_id == project.id)
        .group_by(Risk.impact)
        .all()
    )
    risk_probability_rows = (
        db.query(Risk.probability, func.count(Risk.id))
        .filter(Risk.project_id == project.id)
        .group_by(Risk.probability)
        .all()
    )

    completed_tasks = task_status_counts.get("completed", 0)
    planned_budget = project.planned_budget
    actual_cost = project.actual_cost
    budget_utilization = (
        _percentage(actual_cost, planned_budget)
        if actual_cost is not None and planned_budget not in (None, Decimal("0"))
        else None
    )
    completion_percentage = (
        _percentage(Decimal(completed_tasks), Decimal(total_tasks))
        if total_tasks
        else None
    )

    category_analytics = [
        ExpenseCategoryAnalytics(
            category=category,
            record_count=count,
            amount=_money(amount),
        )
        for category, count, amount in sorted(
            expense_category_rows,
            key=lambda row: (row[0] is not None, row[0] or ""),
        )
    ]
    monthly_analytics = [
        MonthlyExpenseAnalytics(
            year=int(year),
            month=int(month),
            record_count=count,
            amount=_money(amount),
        )
        for year, month, count, amount in expense_month_rows
    ]
    total_expense_records = sum(item.record_count for item in category_analytics)
    total_expense_amount = _money(sum(
        (item.amount for item in category_analytics),
        start=Decimal("0.00"),
    ))

    probability_distribution = [
        RiskProbabilityAnalytics(value=value, count=count)
        for value, count in sorted(
            risk_probability_rows,
            key=lambda row: (row[0] is not None, row[0] or Decimal("0")),
        )
    ]

    evm_metrics = calculate_evm_metrics(
        bac=planned_budget,
        pv=None,
        ev=None,
        ac=actual_cost,
    )

    return ProjectAnalyticsResponse(
        project=ProjectAnalyticsOverview(
            id=project.id,
            name=project.name,
            status=project.status,
            planned_budget=planned_budget,
            actual_cost=actual_cost,
            budget_utilization_percentage=budget_utilization,
            start_date=project.start_date,
            deadline=project.deadline,
        ),
        tasks=TaskAnalytics(
            total_tasks=total_tasks,
            completed_tasks=completed_tasks,
            in_progress_tasks=task_status_counts.get("in_progress", 0),
            pending_tasks=task_status_counts.get("pending", 0),
            completion_percentage=completion_percentage,
            overdue_tasks=overdue_tasks,
            by_status=_count_distribution(task_status_rows),
            by_priority=_count_distribution(task_priority_rows),
        ),
        expenses=ExpenseAnalytics(
            total_records=total_expense_records,
            total_amount=total_expense_amount,
            by_category=category_analytics,
            monthly_trends=monthly_analytics,
        ),
        risks=RiskAnalytics(
            total_risks=sum(count for _, count in risk_status_rows),
            by_status=_count_distribution(risk_status_rows),
            by_impact=_count_distribution(risk_impact_rows),
            probability_distribution=probability_distribution,
        ),
        evm=EVMAnalytics(
            metrics=EVMMetricsResponse.model_validate(asdict(evm_metrics)),
            assumptions=list(EVM_ASSUMPTIONS),
            limitations=list(EVM_LIMITATIONS),
        ),
    )
