from datetime import date
from decimal import Decimal

from pydantic import BaseModel, ConfigDict, Field

from app.schemas.evm import EVMMetricsResponse


class ProjectAnalyticsOverview(BaseModel):
    """Project identity, budget, dates, and budget utilization."""

    model_config = ConfigDict(extra="forbid")

    id: int
    name: str
    status: str | None
    planned_budget: Decimal = Field(description="Project BAC in the project's stored monetary unit.")
    actual_cost: Decimal | None = Field(
        description="Project-reported actual cost; recorded expense totals are not added."
    )
    budget_utilization_percentage: Decimal | None = Field(
        description="Actual cost divided by planned budget, as a percentage; null when undefined."
    )
    start_date: date | None
    deadline: date | None


class CountDistribution(BaseModel):
    """Count of records for an exact status, priority, or impact value."""

    model_config = ConfigDict(extra="forbid")

    value: str | None
    count: int


class TaskAnalytics(BaseModel):
    """Task counts, distributions, completion, and overdue totals."""

    model_config = ConfigDict(extra="forbid")

    total_tasks: int
    completed_tasks: int
    in_progress_tasks: int
    pending_tasks: int
    completion_percentage: Decimal | None = Field(
        description="Completed tasks divided by total tasks; null when there are no tasks."
    )
    overdue_tasks: int
    by_status: list[CountDistribution]
    by_priority: list[CountDistribution]


class ExpenseCategoryAnalytics(BaseModel):
    """Recorded expense count and amount for one category."""

    model_config = ConfigDict(extra="forbid")

    category: str | None
    record_count: int
    amount: Decimal


class MonthlyExpenseAnalytics(BaseModel):
    """Recorded expense count and amount for one calendar month."""

    model_config = ConfigDict(extra="forbid")

    year: int
    month: int
    record_count: int
    amount: Decimal


class ExpenseAnalytics(BaseModel):
    """Recorded expense totals, by-category breakdown, and monthly trends."""

    model_config = ConfigDict(extra="forbid")

    total_records: int
    total_amount: Decimal = Field(
        description="Sum of expenses.amount; separate from project.actual_cost."
    )
    by_category: list[ExpenseCategoryAnalytics]
    monthly_trends: list[MonthlyExpenseAnalytics]


class RiskProbabilityAnalytics(BaseModel):
    """Exact stored probability value and number of risks with that value."""

    model_config = ConfigDict(extra="forbid")

    value: Decimal | None
    count: int


class RiskAnalytics(BaseModel):
    """Risk counts and exact status, impact, and probability distributions."""

    model_config = ConfigDict(extra="forbid")

    total_risks: int
    by_status: list[CountDistribution]
    by_impact: list[CountDistribution]
    probability_distribution: list[RiskProbabilityAnalytics]


class EVMAnalytics(BaseModel):
    """EVM calculations and their existing documented assumptions."""

    model_config = ConfigDict(extra="forbid")

    metrics: EVMMetricsResponse
    assumptions: list[str]
    limitations: list[str]


class ProjectAnalyticsResponse(BaseModel):
    """Project analytics response with project-scoped metric groups."""

    model_config = ConfigDict(extra="forbid")

    project: ProjectAnalyticsOverview
    tasks: TaskAnalytics
    expenses: ExpenseAnalytics
    risks: RiskAnalytics
    evm: EVMAnalytics
