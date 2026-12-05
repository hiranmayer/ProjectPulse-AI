from datetime import date, timedelta
from types import SimpleNamespace

import pytest
from sqlalchemy.engine import make_url

from app.schemas.expense import ExpenseCreate
from app.schemas.project import ProjectCreate
from app.schemas.risk import RiskCreate
from app.schemas.task import TaskCreate
from app.schemas.team_member import TeamMemberCreate
from app.schemas.user import UserCreate
from scripts.seed_demo_data import (
    DEMO_SEED_FLAG,
    DEMO_USER_EMAIL,
    DEMO_USER_NAME,
    DemoSeedSafetyError,
    _get_or_create,
    _record_counts,
    build_demo_plan,
    is_local_database_url,
    require_explicit_seed_flag,
)


def test_seed_requires_explicit_opt_in():
    with pytest.raises(DemoSeedSafetyError, match=DEMO_SEED_FLAG):
        require_explicit_seed_flag({})

    require_explicit_seed_flag({DEMO_SEED_FLAG: "1"})


def test_database_guard_accepts_only_local_targets():
    assert is_local_database_url(make_url("sqlite:///demo.db"))
    assert is_local_database_url(make_url("postgresql://user:pass@localhost/projectpulse"))
    assert is_local_database_url(make_url("postgresql://user:pass@127.0.0.1/projectpulse"))
    assert not is_local_database_url(make_url("postgresql://user:pass@db.example.com/projectpulse"))
    assert not is_local_database_url(make_url("mysql://user:pass@localhost/projectpulse"))


def test_demo_plan_validates_against_existing_schemas_and_counts():
    today = date.today()
    plan = build_demo_plan(today)
    assert DEMO_USER_EMAIL == "projectpulse.showcase@projectpulse.demo"
    assert len(plan) == 4
    assert sum(len(project.tasks) for project in plan) == 24
    assert sum(len(project.team_members) for project in plan) == 9
    assert sum(len(project.expenses) for project in plan) == 24
    assert sum(len(project.risks) for project in plan) == 9

    UserCreate.model_validate(
        {
            "name": DEMO_USER_NAME,
            "email": DEMO_USER_EMAIL,
            "password": "test-only-password-123",
        }
    )

    for project in plan:
        project_start = today + timedelta(days=project.start_day)
        project_deadline = today + timedelta(days=project.deadline_day)
        ProjectCreate.model_validate(
            {
                "name": project.name,
                "description": project.description,
                "status": project.status,
                "planned_budget": project.planned_budget,
                "actual_cost": project.actual_cost,
                "start_date": project_start,
                "deadline": project_deadline,
            }
        )
        assert project_deadline >= project_start

        for task in project.tasks:
            assert task.due_day >= task.start_day
            TaskCreate.model_validate(
                {
                    "title": task.title,
                    "description": task.description,
                    "status": task.status,
                    "priority": task.priority,
                    "estimated_hours": task.estimated_hours,
                    "actual_hours": task.actual_hours,
                    "start_date": project_start + timedelta(days=task.start_day),
                    "due_date": project_start + timedelta(days=task.due_day),
                }
            )

        for member in project.team_members:
            TeamMemberCreate.model_validate(
                {
                    "name": member.name,
                    "role": member.role,
                    "hourly_rate": member.hourly_rate,
                    "availability_hours": member.availability_hours,
                    "skills": member.skills,
                }
            )

        for expense in project.expenses:
            expense_date = project_start + timedelta(days=expense.day)
            assert expense_date <= today
            ExpenseCreate.model_validate(
                {
                    "category": expense.category,
                    "description": expense.description,
                    "amount": expense.amount,
                    "expense_date": expense_date,
                }
            )

        for risk in project.risks:
            RiskCreate.model_validate(
                {
                    "title": risk.title,
                    "description": risk.description,
                    "probability": risk.probability,
                    "impact": risk.impact,
                    "mitigation_plan": risk.mitigation_plan,
                    "status": risk.status,
                }
            )


def test_seed_natural_keys_are_unique_within_each_project():
    plan = build_demo_plan(date(2026, 12, 5))
    for project in plan:
        assert len({task.title for task in project.tasks}) == len(project.tasks)
        assert len({member.name for member in project.team_members}) == len(project.team_members)
        assert len({expense.description for expense in project.expenses}) == len(project.expenses)
        assert len({risk.title for risk in project.risks}) == len(project.risks)


def test_existing_seed_record_is_reused_without_modification():
    existing = SimpleNamespace(title="Existing demo task", status="completed")
    counts = _record_counts()

    class FakeQuery:
        def filter_by(self, **_filters):
            return self

        def one_or_none(self):
            return existing

    class FakeSession:
        def __init__(self):
            self.added = []

        def query(self, _model):
            return FakeQuery()

        def add(self, record):
            self.added.append(record)

        def flush(self):
            raise AssertionError("An existing row should not be flushed or updated")

    db = FakeSession()
    result = _get_or_create(
        db,
        object,
        {"title": "Existing demo task"},
        {"title": "Existing demo task", "status": "pending"},
        counts,
        "tasks",
    )

    assert result is existing
    assert existing.status == "completed"
    assert db.added == []
    assert counts["tasks"] == {"created": 0, "existing": 1}
