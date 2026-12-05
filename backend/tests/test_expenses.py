import os
from datetime import date
from decimal import Decimal

import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

os.environ["DATABASE_URL"] = "sqlite://"
os.environ.setdefault("JWT_SECRET_KEY", "test-only-expense-secret")

from app.api.deps import get_current_user, get_db
from app.api.routes.expenses import router as expenses_router
from app.database.connection import Base
from app.models.expense import Expense
from app.models.project import Project
from app.models.user import User


@pytest.fixture
def expense_api():
    test_engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    Base.metadata.create_all(bind=test_engine)
    test_session_factory = sessionmaker(bind=test_engine, autoflush=False, autocommit=False)
    db = test_session_factory()
    owner = User(name="Owner", email="expense-owner@example.com", hashed_password="hashed")
    other_user = User(name="Other", email="expense-other@example.com", hashed_password="hashed")
    db.add_all([owner, other_user])
    db.commit()
    db.refresh(owner)
    db.refresh(other_user)

    owned_project = Project(
        owner_id=owner.id,
        name="Owned project",
        planned_budget=Decimal("1000.00"),
        actual_cost=Decimal("125.00"),
    )
    other_project = Project(
        owner_id=other_user.id,
        name="Other project",
        planned_budget=Decimal("1000.00"),
    )
    db.add_all([owned_project, other_project])
    db.commit()
    db.refresh(owned_project)
    db.refresh(other_project)
    current_user_id = {"value": owner.id}

    app = FastAPI()
    app.include_router(expenses_router)

    def override_get_db():
        yield db

    def override_get_current_user():
        return db.get(User, current_user_id["value"])

    app.dependency_overrides[get_db] = override_get_db
    app.dependency_overrides[get_current_user] = override_get_current_user

    with TestClient(app) as client:
        yield (
            client,
            db,
            owner,
            other_user,
            owned_project,
            other_project,
            current_user_id,
            app,
        )

    db.close()
    Base.metadata.drop_all(bind=test_engine)
    test_engine.dispose()


def expense_payload(**overrides):
    payload = {
        "category": "Travel",
        "description": "Client site visit",
        "amount": "125.50",
        "expense_date": "2026-03-15",
    }
    return {**payload, **overrides}


def test_create_expense_for_owned_project_does_not_change_project_actual_cost(expense_api):
    client, db, _, _, project, *_ = expense_api

    response = client.post(
        f"/projects/{project.id}/expenses/",
        json=expense_payload(),
    )

    assert response.status_code == 201
    assert response.json()["project_id"] == project.id
    assert response.json()["category"] == "Travel"
    assert Decimal(response.json()["amount"]) == Decimal("125.50")
    db.refresh(project)
    assert project.actual_cost == Decimal("125.00")


def test_list_expenses_for_owned_project(expense_api):
    client, db, _, _, project, *_ = expense_api
    db.add_all(
        [
            Expense(
                project_id=project.id,
                category="Travel",
                amount=Decimal("25.00"),
                expense_date=date(2026, 1, 1),
            ),
            Expense(
                project_id=project.id,
                category="Software",
                amount=Decimal("10.00"),
                expense_date=date(2026, 2, 1),
            ),
        ]
    )
    db.commit()

    response = client.get(f"/projects/{project.id}/expenses/")

    assert response.status_code == 200
    assert [item["category"] for item in response.json()] == ["Software", "Travel"]


def test_get_expense_owned_by_current_user(expense_api):
    client, db, _, _, project, *_ = expense_api
    expense = Expense(
        project_id=project.id,
        category="Equipment",
        amount=Decimal("30.00"),
        expense_date=date(2026, 2, 2),
    )
    db.add(expense)
    db.commit()
    db.refresh(expense)

    response = client.get(f"/expenses/{expense.id}")

    assert response.status_code == 200
    assert response.json()["id"] == expense.id


def test_put_replaces_expense_fields_and_project(expense_api):
    client, db, _, _, project, *_ = expense_api
    expense = Expense(
        project_id=project.id,
        category="Old category",
        description="Old details",
        amount=Decimal("1.00"),
        expense_date=date(2026, 1, 1),
    )
    db.add(expense)
    db.commit()
    db.refresh(expense)

    response = client.put(
        f"/expenses/{expense.id}",
        json=expense_payload(project_id=project.id, category="Meals"),
    )

    assert response.status_code == 200
    assert response.json()["category"] == "Meals"
    assert response.json()["description"] == "Client site visit"
    assert Decimal(response.json()["amount"]) == Decimal("125.50")


def test_put_requires_complete_expense_replacement(expense_api):
    client, db, _, _, project, *_ = expense_api
    expense = Expense(
        project_id=project.id,
        category="Original",
        amount=Decimal("2.00"),
        expense_date=date(2026, 1, 1),
    )
    db.add(expense)
    db.commit()
    db.refresh(expense)

    response = client.put(
        f"/expenses/{expense.id}",
        json={"project_id": project.id, "category": "Incomplete"},
    )

    assert response.status_code == 422
    assert db.get(Expense, expense.id).category == "Original"


def test_patch_preserves_omitted_expense_fields(expense_api):
    client, db, _, _, project, *_ = expense_api
    expense = Expense(
        project_id=project.id,
        category="Travel",
        description="Keep the note",
        amount=Decimal("80.00"),
        expense_date=date(2026, 1, 4),
    )
    db.add(expense)
    db.commit()
    db.refresh(expense)

    response = client.patch(f"/expenses/{expense.id}", json={"amount": "95.25"})

    assert response.status_code == 200
    assert response.json()["category"] == "Travel"
    assert response.json()["description"] == "Keep the note"
    assert Decimal(response.json()["amount"]) == Decimal("95.25")
    assert response.json()["expense_date"] == "2026-01-04"


def test_delete_expense_does_not_change_project_actual_cost(expense_api):
    client, db, _, _, project, *_ = expense_api
    expense = Expense(
        project_id=project.id,
        category="Supplies",
        amount=Decimal("15.00"),
        expense_date=date(2026, 1, 5),
    )
    db.add(expense)
    db.commit()
    db.refresh(expense)

    response = client.delete(f"/expenses/{expense.id}")

    assert response.status_code == 204
    assert db.get(Expense, expense.id) is None
    db.refresh(project)
    assert project.actual_cost == Decimal("125.00")


@pytest.mark.parametrize(
    "overrides",
    [
        {"category": "   "},
        {"category": "x" * 101},
        {"description": "x" * 2001},
        {"amount": "-0.01"},
        {"amount": "1.234"},
        {"amount": "10000000000.00"},
        {"expense_date": "not-a-date"},
    ],
)
def test_create_rejects_invalid_expense_data(expense_api, overrides):
    client, _, _, _, project, *_ = expense_api

    response = client.post(
        f"/projects/{project.id}/expenses/",
        json=expense_payload(**overrides),
    )

    assert response.status_code == 422


def test_empty_patch_and_invalid_patch_return_422(expense_api):
    client, db, _, _, project, *_ = expense_api
    expense = Expense(
        project_id=project.id,
        category="Supplies",
        amount=Decimal("15.00"),
        expense_date=date(2026, 1, 5),
    )
    db.add(expense)
    db.commit()
    db.refresh(expense)

    assert client.patch(f"/expenses/{expense.id}", json={}).status_code == 422
    assert client.patch(
        f"/expenses/{expense.id}",
        json={"amount": None},
    ).status_code == 422
    assert client.patch(
        f"/expenses/{expense.id}",
        json={"expense_date": "not-a-date"},
    ).status_code == 422


def test_nonexistent_project_and_expense_return_404(expense_api):
    client, *_ = expense_api

    assert client.get("/projects/9999/expenses/").status_code == 404
    assert client.post(
        "/projects/9999/expenses/",
        json=expense_payload(),
    ).status_code == 404
    assert client.get("/expenses/9999").status_code == 404
    assert client.put(
        "/expenses/9999",
        json=expense_payload(project_id=1),
    ).status_code == 404
    assert client.patch("/expenses/9999", json={"category": "Missing"}).status_code == 404
    assert client.delete("/expenses/9999").status_code == 404


def test_expense_routes_require_authentication(expense_api):
    client, _, _, _, project, _, _, app = expense_api
    app.dependency_overrides.pop(get_current_user)

    response = client.get(f"/projects/{project.id}/expenses/")

    assert response.status_code == 401


def test_user_cannot_access_another_users_expenses(expense_api):
    client, db, _, other_user, _, other_project, current_user_id, _ = expense_api
    expense = Expense(
        project_id=other_project.id,
        category="Private",
        amount=Decimal("10.00"),
        expense_date=date(2026, 1, 1),
    )
    db.add(expense)
    db.commit()
    db.refresh(expense)

    assert client.get(f"/projects/{other_project.id}/expenses/").status_code == 404
    assert client.get(f"/expenses/{expense.id}").status_code == 404
    assert client.put(
        f"/expenses/{expense.id}",
        json=expense_payload(project_id=other_project.id),
    ).status_code == 404
    assert client.patch(
        f"/expenses/{expense.id}",
        json={"category": "Unauthorized"},
    ).status_code == 404
    assert client.delete(f"/expenses/{expense.id}").status_code == 404

    current_user_id["value"] = other_user.id
    assert client.get(f"/expenses/{expense.id}").status_code == 200


def test_user_cannot_create_or_move_expenses_under_another_users_project(expense_api):
    client, db, _, _, project, other_project, *_ = expense_api

    create_response = client.post(
        f"/projects/{other_project.id}/expenses/",
        json=expense_payload(),
    )
    expense = Expense(
        project_id=project.id,
        category="Owned",
        amount=Decimal("10.00"),
        expense_date=date(2026, 1, 1),
    )
    db.add(expense)
    db.commit()
    db.refresh(expense)
    move_response = client.patch(
        f"/expenses/{expense.id}",
        json={"project_id": other_project.id},
    )

    assert create_response.status_code == 404
    assert move_response.status_code == 404
    assert db.query(Expense).filter(Expense.project_id == other_project.id).count() == 0
    assert db.get(Expense, expense.id).project_id == project.id
