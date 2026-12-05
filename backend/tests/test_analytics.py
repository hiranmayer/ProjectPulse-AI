import os
from datetime import date, timedelta
from decimal import Decimal

import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

os.environ["DATABASE_URL"] = "sqlite://"
os.environ.setdefault("JWT_SECRET_KEY", "test-only-analytics-secret")

from app.api.deps import get_current_user, get_db
from app.api.routes.analytics import router as analytics_router
from app.database.connection import Base
from app.models.expense import Expense
from app.models.project import Project
from app.models.risk import Risk
from app.models.task import Task
from app.models.user import User


@pytest.fixture
def analytics_api():
    test_engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    Base.metadata.create_all(bind=test_engine)
    test_session_factory = sessionmaker(bind=test_engine, autoflush=False, autocommit=False)
    db = test_session_factory()
    owner = User(name="Owner", email="analytics-owner@example.com", hashed_password="hashed")
    other_user = User(name="Other", email="analytics-other@example.com", hashed_password="hashed")
    db.add_all([owner, other_user])
    db.commit()
    db.refresh(owner)
    db.refresh(other_user)

    owned_project = Project(
        owner_id=owner.id,
        name="Owned project",
        status="active",
        planned_budget=Decimal("1000.00"),
        actual_cost=Decimal("250.00"),
        start_date=date(2025, 1, 1),
        deadline=date(2025, 12, 31),
    )
    empty_project = Project(
        owner_id=owner.id,
        name="Empty project",
        planned_budget=Decimal("0.00"),
        actual_cost=Decimal("0.00"),
    )
    other_project = Project(
        owner_id=other_user.id,
        name="Private project",
        planned_budget=Decimal("500.00"),
        actual_cost=Decimal("100.00"),
    )
    db.add_all([owned_project, empty_project, other_project])
    db.commit()
    db.refresh(owned_project)
    db.refresh(empty_project)
    db.refresh(other_project)
    current_user_id = {"value": owner.id}

    app = FastAPI()
    app.include_router(analytics_router)

    def override_get_db():
        yield db

    def override_get_current_user():
        return db.get(User, current_user_id["value"])

    app.dependency_overrides[get_db] = override_get_db
    app.dependency_overrides[get_current_user] = override_get_current_user

    with TestClient(app) as client:
        yield client, db, owned_project, empty_project, other_project, current_user_id, app

    db.close()
    Base.metadata.drop_all(bind=test_engine)
    test_engine.dispose()


def test_project_analytics_aggregates_supported_data_and_evm(analytics_api):
    client, db, project, *_ = analytics_api
    yesterday = date.today() - timedelta(days=1)
    tomorrow = date.today() + timedelta(days=1)
    db.add_all(
        [
            Task(project_id=project.id, title="Complete", status="completed", priority="high", due_date=yesterday),
            Task(project_id=project.id, title="In progress", status="in_progress", priority="high", due_date=yesterday),
            Task(project_id=project.id, title="Pending", status="pending", priority="low", due_date=tomorrow),
            Task(project_id=project.id, title="Blocked", status="blocked", priority="medium", due_date=yesterday),
            Task(project_id=project.id, title="Cancelled", status="cancelled", priority="low", due_date=yesterday),
        ]
    )
    db.add_all(
        [
            Expense(
                project_id=project.id,
                category="Travel",
                amount=Decimal("30.10"),
                expense_date=date(2025, 1, 3),
            ),
            Expense(
                project_id=project.id,
                category="Travel",
                amount=Decimal("19.90"),
                expense_date=date(2025, 1, 15),
            ),
            Expense(
                project_id=project.id,
                category="Tools",
                amount=Decimal("50.00"),
                expense_date=date(2025, 2, 2),
            ),
        ]
    )
    db.add_all(
        [
            Risk(
                project_id=project.id,
                title="Provider disruption",
                probability=Decimal("35.00"),
                impact="high",
                status="open",
            ),
            Risk(
                project_id=project.id,
                title="Schedule dependency",
                probability=Decimal("35.00"),
                impact="critical",
                status="mitigated",
            ),
            Risk(
                project_id=project.id,
                title="Data migration",
                probability=Decimal("10.00"),
                impact="high",
                status="open",
            ),
        ]
    )
    db.commit()

    response = client.get(f"/projects/{project.id}/analytics")

    assert response.status_code == 200
    data = response.json()

    assert data["project"] == {
        "id": project.id,
        "name": "Owned project",
        "status": "active",
        "planned_budget": "1000.00",
        "actual_cost": "250.00",
        "budget_utilization_percentage": "25.00",
        "start_date": "2025-01-01",
        "deadline": "2025-12-31",
    }

    tasks = data["tasks"]
    assert tasks["total_tasks"] == 5
    assert tasks["completed_tasks"] == 1
    assert tasks["in_progress_tasks"] == 1
    assert tasks["pending_tasks"] == 1
    assert Decimal(tasks["completion_percentage"]) == Decimal("20.00")
    assert tasks["overdue_tasks"] == 2
    assert {item["value"]: item["count"] for item in tasks["by_status"]} == {
        "completed": 1,
        "in_progress": 1,
        "pending": 1,
        "blocked": 1,
        "cancelled": 1,
    }
    assert {item["value"]: item["count"] for item in tasks["by_priority"]} == {
        "high": 2,
        "low": 2,
        "medium": 1,
    }

    expenses = data["expenses"]
    assert expenses["total_records"] == 3
    assert Decimal(expenses["total_amount"]) == Decimal("100.00")
    assert {
        item["category"]: (item["record_count"], Decimal(item["amount"]))
        for item in expenses["by_category"]
    } == {
        "Travel": (2, Decimal("50.00")),
        "Tools": (1, Decimal("50.00")),
    }
    assert [
        (item["year"], item["month"], item["record_count"], Decimal(item["amount"]))
        for item in expenses["monthly_trends"]
    ] == [
        (2025, 1, 2, Decimal("50.00")),
        (2025, 2, 1, Decimal("50.00")),
    ]

    risks = data["risks"]
    assert risks["total_risks"] == 3
    assert {item["value"]: item["count"] for item in risks["by_status"]} == {
        "open": 2,
        "mitigated": 1,
    }
    assert {item["value"]: item["count"] for item in risks["by_impact"]} == {
        "high": 2,
        "critical": 1,
    }
    assert {
        Decimal(item["value"]): item["count"]
        for item in risks["probability_distribution"]
    } == {
        Decimal("10.00"): 1,
        Decimal("35.00"): 2,
    }

    evm = data["evm"]
    assert Decimal(evm["metrics"]["bac"]) == Decimal("1000.00")
    assert Decimal(evm["metrics"]["ac"]) == Decimal("250.00")
    assert evm["metrics"]["pv"] is None
    assert evm["metrics"]["ev"] is None
    assert evm["metrics"]["cv"] is None
    assert evm["metrics"]["cpi"] is None
    assert any("time-phased" in item for item in evm["limitations"])
    assert expenses["total_amount"] != evm["metrics"]["ac"]


def test_empty_project_returns_empty_distributions_and_undefined_percentages(analytics_api):
    client, _, _, project, *_ = analytics_api

    response = client.get(f"/projects/{project.id}/analytics")

    assert response.status_code == 200
    data = response.json()
    assert data["project"]["start_date"] is None
    assert data["project"]["deadline"] is None
    assert data["project"]["budget_utilization_percentage"] is None
    assert data["tasks"]["total_tasks"] == 0
    assert data["tasks"]["completed_tasks"] == 0
    assert data["tasks"]["overdue_tasks"] == 0
    assert data["tasks"]["completion_percentage"] is None
    assert data["tasks"]["by_status"] == []
    assert data["tasks"]["by_priority"] == []
    assert data["expenses"]["total_records"] == 0
    assert Decimal(data["expenses"]["total_amount"]) == Decimal("0.00")
    assert data["expenses"]["by_category"] == []
    assert data["expenses"]["monthly_trends"] == []
    assert data["risks"]["total_risks"] == 0
    assert data["risks"]["by_status"] == []
    assert data["risks"]["by_impact"] == []
    assert data["risks"]["probability_distribution"] == []
    assert Decimal(data["evm"]["metrics"]["bac"]) == Decimal("0.00")
    assert data["evm"]["metrics"]["pv"] is None
    assert data["evm"]["metrics"]["ev"] is None


def test_analytics_requires_authentication(analytics_api):
    client, _, project, *_rest, app = analytics_api
    app.dependency_overrides.pop(get_current_user)

    response = client.get(f"/projects/{project.id}/analytics")

    assert response.status_code == 401


def test_analytics_hides_other_users_project(analytics_api):
    client, _, _, _, other_project, *_ = analytics_api

    response = client.get(f"/projects/{other_project.id}/analytics")

    assert response.status_code == 404


def test_analytics_returns_404_for_missing_project(analytics_api):
    client, *_ = analytics_api

    response = client.get("/projects/9999/analytics")

    assert response.status_code == 404
