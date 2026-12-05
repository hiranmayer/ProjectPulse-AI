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
os.environ.setdefault("JWT_SECRET_KEY", "test-only-task-secret")

from app.api.deps import get_current_user, get_db
from app.api.routes.tasks import router as tasks_router
from app.database.connection import Base
from app.models.project import Project
from app.models.task import Task
from app.models.user import User


@pytest.fixture
def task_api():
    test_engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    Base.metadata.create_all(bind=test_engine)
    test_session_factory = sessionmaker(bind=test_engine, autoflush=False, autocommit=False)
    db = test_session_factory()
    owner = User(name="Owner", email="task-owner@example.com", hashed_password="hashed")
    other_user = User(name="Other", email="task-other@example.com", hashed_password="hashed")
    db.add_all([owner, other_user])
    db.commit()
    db.refresh(owner)
    db.refresh(other_user)

    owned_project = Project(
        owner_id=owner.id,
        name="Owned project",
        planned_budget=Decimal("1000.00"),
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
    app.include_router(tasks_router)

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


def task_payload(**overrides):
    payload = {
        "title": "Implement task API",
        "description": "Build authenticated CRUD endpoints",
        "status": "pending",
        "priority": "high",
        "estimated_hours": "8.50",
        "actual_hours": "2.00",
        "start_date": "2026-01-10",
        "due_date": "2026-01-20",
    }
    return {**payload, **overrides}


def test_create_task_for_owned_project(task_api):
    client, _, _, _, project, *_ = task_api

    response = client.post(
        f"/projects/{project.id}/tasks/",
        json=task_payload(),
    )

    assert response.status_code == 201
    assert response.json()["project_id"] == project.id
    assert response.json()["title"] == "Implement task API"
    assert response.json()["priority"] == "high"


def test_list_tasks_for_owned_project(task_api):
    client, db, _, _, project, *_ = task_api
    db.add_all(
        [
            Task(project_id=project.id, title="First"),
            Task(project_id=project.id, title="Second"),
        ]
    )
    db.commit()

    response = client.get(f"/projects/{project.id}/tasks/")

    assert response.status_code == 200
    assert [task["title"] for task in response.json()] == ["First", "Second"]


def test_retrieve_task_owned_by_current_user(task_api):
    client, db, _, _, project, *_ = task_api
    task = Task(project_id=project.id, title="Retrieve me")
    db.add(task)
    db.commit()
    db.refresh(task)

    response = client.get(f"/tasks/{task.id}")

    assert response.status_code == 200
    assert response.json()["id"] == task.id


def test_put_replaces_task_fields_and_project(task_api):
    client, db, _, _, project, *_ = task_api
    task = Task(project_id=project.id, title="Before")
    db.add(task)
    db.commit()
    db.refresh(task)

    response = client.put(
        f"/tasks/{task.id}",
        json=task_payload(project_id=project.id, title="After"),
    )

    assert response.status_code == 200
    assert response.json()["project_id"] == project.id
    assert response.json()["title"] == "After"
    assert response.json()["status"] == "pending"
    assert Decimal(response.json()["estimated_hours"]) == Decimal("8.50")


def test_patch_preserves_omitted_task_fields(task_api):
    client, db, _, _, project, *_ = task_api
    task = Task(
        project_id=project.id,
        title="Before",
        description="Keep this",
        status="in_progress",
        priority="high",
        estimated_hours=Decimal("6.00"),
        actual_hours=Decimal("2.00"),
    )
    db.add(task)
    db.commit()
    db.refresh(task)

    response = client.patch(f"/tasks/{task.id}", json={"title": "After"})

    assert response.status_code == 200
    assert response.json()["title"] == "After"
    assert response.json()["description"] == "Keep this"
    assert response.json()["status"] == "in_progress"
    assert response.json()["priority"] == "high"
    assert Decimal(response.json()["estimated_hours"]) == Decimal("6.00")
    assert Decimal(response.json()["actual_hours"]) == Decimal("2.00")


def test_delete_task(task_api):
    client, db, _, _, project, *_ = task_api
    task = Task(project_id=project.id, title="Delete me")
    db.add(task)
    db.commit()
    db.refresh(task)

    response = client.delete(f"/tasks/{task.id}")

    assert response.status_code == 204
    assert db.get(Task, task.id) is None


@pytest.mark.parametrize(
    "overrides",
    [
        {"title": "   "},
        {"status": "unknown"},
        {"priority": "critical"},
        {"estimated_hours": "-1"},
        {"actual_hours": "-0.01"},
        {"start_date": "2026-02-01", "due_date": "2026-01-01"},
    ],
)
def test_create_rejects_invalid_task_data(task_api, overrides):
    client, _, _, _, project, *_ = task_api

    response = client.post(
        f"/projects/{project.id}/tasks/",
        json=task_payload(**overrides),
    )

    assert response.status_code == 422


def test_nonexistent_project_and_task_return_404(task_api):
    client, *_ = task_api

    assert client.get("/projects/9999/tasks/").status_code == 404
    assert client.post("/projects/9999/tasks/", json=task_payload()).status_code == 404
    assert client.get("/tasks/9999").status_code == 404
    assert client.put("/tasks/9999", json=task_payload(project_id=1)).status_code == 404
    assert client.patch("/tasks/9999", json={"title": "Missing"}).status_code == 404
    assert client.delete("/tasks/9999").status_code == 404


def test_tasks_require_authentication(task_api):
    client, _, _, _, project, _, _, app = task_api
    app.dependency_overrides.pop(get_current_user)

    response = client.get(f"/projects/{project.id}/tasks/")

    assert response.status_code == 401


def test_user_cannot_access_another_users_project_tasks(task_api):
    client, db, _, other_user, _, other_project, current_user_id, _ = task_api
    task = Task(project_id=other_project.id, title="Private task")
    db.add(task)
    db.commit()
    db.refresh(task)

    assert client.get(f"/projects/{other_project.id}/tasks/").status_code == 404
    assert client.get(f"/tasks/{task.id}").status_code == 404

    current_user_id["value"] = other_user.id
    assert client.get(f"/tasks/{task.id}").status_code == 200


def test_user_cannot_create_task_under_another_users_project(task_api):
    client, db, _, _, _, other_project, *_ = task_api

    response = client.post(
        f"/projects/{other_project.id}/tasks/",
        json=task_payload(),
    )

    assert response.status_code == 404
    assert db.query(Task).filter(Task.project_id == other_project.id).count() == 0


def test_user_cannot_move_task_to_another_users_project(task_api):
    client, db, _, _, project, other_project, *_ = task_api
    task = Task(project_id=project.id, title="Keep in owned project")
    db.add(task)
    db.commit()
    db.refresh(task)

    response = client.patch(
        f"/tasks/{task.id}",
        json={"project_id": other_project.id},
    )

    assert response.status_code == 404
    assert db.get(Task, task.id).project_id == project.id


def test_patch_rejects_empty_or_invalid_payload(task_api):
    client, db, _, _, project, *_ = task_api
    task = Task(
        project_id=project.id,
        title="Validate patches",
        start_date=date(2026, 2, 1),
    )
    db.add(task)
    db.commit()
    db.refresh(task)

    assert client.patch(f"/tasks/{task.id}", json={}).status_code == 422
    assert client.patch(f"/tasks/{task.id}", json={"actual_hours": "-1"}).status_code == 422
    assert client.patch(f"/tasks/{task.id}", json={"due_date": "2026-01-01"}).status_code == 422
