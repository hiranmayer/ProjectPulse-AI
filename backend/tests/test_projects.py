import os
import sqlite3
from decimal import Decimal

import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient
from sqlalchemy import (
    Boolean,
    Column,
    Date,
    DateTime,
    Integer,
    MetaData,
    Numeric,
    String,
    Table,
    Text,
    create_engine,
)
from sqlalchemy.exc import DBAPIError, IntegrityError, OperationalError
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

os.environ["DATABASE_URL"] = "sqlite://"
os.environ.setdefault("JWT_SECRET_KEY", "test-only-project-secret")

from app.api.deps import get_current_user, get_db
from app.api.routes.projects import (
    is_missing_project_owner_column,
    router as projects_router,
)
from app.database.connection import Base
from app.models.project import Project
from app.models.task import Task
from app.models.user import User


@pytest.fixture
def project_api():
    test_engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    Base.metadata.create_all(bind=test_engine)
    test_session_factory = sessionmaker(bind=test_engine, autoflush=False, autocommit=False)
    db = test_session_factory()
    owner = User(name="Owner", email="owner@example.com", hashed_password="hashed")
    other_user = User(name="Other", email="other@example.com", hashed_password="hashed")
    db.add_all([owner, other_user])
    db.commit()
    db.refresh(owner)
    db.refresh(other_user)
    current_user_id = {"value": owner.id}

    app = FastAPI()
    app.include_router(projects_router)

    def override_get_db():
        yield db

    def override_get_current_user():
        return db.get(User, current_user_id["value"])

    app.dependency_overrides[get_db] = override_get_db
    app.dependency_overrides[get_current_user] = override_get_current_user

    with TestClient(app) as client:
        yield client, db, owner, other_user, current_user_id, app

    db.close()
    Base.metadata.drop_all(bind=test_engine)
    test_engine.dispose()


def project_payload(**overrides):
    payload = {
        "name": "Website Refresh",
        "description": "Refresh the public website",
        "status": "planning",
        "planned_budget": "12500.00",
        "actual_cost": "0.00",
        "start_date": "2026-01-10",
        "deadline": "2026-06-30",
    }
    return {**payload, **overrides}


def test_create_project_assigns_authenticated_owner(project_api):
    client, _, owner, _, _, _ = project_api

    response = client.post("/projects/", json=project_payload())

    assert response.status_code == 201
    assert response.json()["name"] == "Website Refresh"
    assert response.json()["owner_id"] == owner.id


def test_list_projects_returns_only_owned_projects_and_hides_legacy_rows(project_api):
    client, db, owner, other_user, _, _ = project_api
    db.add_all(
        [
            Project(owner_id=owner.id, name="Mine", planned_budget=Decimal("100.00")),
            Project(owner_id=other_user.id, name="Theirs", planned_budget=Decimal("200.00")),
            Project(owner_id=None, name="Legacy", planned_budget=Decimal("300.00")),
        ]
    )
    db.commit()

    response = client.get("/projects/")

    assert response.status_code == 200
    assert [project["name"] for project in response.json()] == ["Mine"]


def test_project_routes_report_pending_owner_migration():
    test_engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    User.__table__.create(bind=test_engine)
    legacy_metadata = MetaData()
    Table(
        "projects",
        legacy_metadata,
        Column("id", Integer, primary_key=True),
        Column("name", String(150), nullable=False),
        Column("description", Text),
        Column("status", String(30)),
        Column("planned_budget", Numeric(12, 2), nullable=False),
        Column("actual_cost", Numeric(12, 2)),
        Column("start_date", Date),
        Column("deadline", Date),
        Column("created_at", DateTime(timezone=True)),
    )
    legacy_metadata.create_all(bind=test_engine)

    db = sessionmaker(bind=test_engine, autoflush=False, autocommit=False)()
    owner = User(name="Owner", email="legacy@example.com", hashed_password="hashed")
    db.add(owner)
    db.commit()
    db.refresh(owner)

    app = FastAPI()
    app.include_router(projects_router)

    def override_get_db():
        yield db

    app.dependency_overrides[get_db] = override_get_db
    app.dependency_overrides[get_current_user] = lambda: owner

    try:
        with TestClient(app) as client:
            list_response = client.get("/projects/")
            create_response = client.post("/projects/", json=project_payload())
    finally:
        db.close()
        test_engine.dispose()

    assert list_response.status_code == 503
    assert create_response.status_code == 503
    assert "schema is not ready" in list_response.json()["detail"]


def test_owner_migration_guard_does_not_match_unrelated_missing_columns():
    error = OperationalError(
        "SELECT projects.name FROM projects",
        {},
        sqlite3.OperationalError("no such column: projects.name"),
    )

    assert not is_missing_project_owner_column(error)


def test_retrieve_project(project_api):
    client, db, owner, _, _, _ = project_api
    project = Project(owner_id=owner.id, name="Retrieve", planned_budget=Decimal("100.00"))
    db.add(project)
    db.commit()
    db.refresh(project)

    response = client.get(f"/projects/{project.id}")

    assert response.status_code == 200
    assert response.json()["id"] == project.id


def test_update_project(project_api):
    client, db, owner, _, _, _ = project_api
    project = Project(owner_id=owner.id, name="Before", planned_budget=Decimal("100.00"))
    db.add(project)
    db.commit()
    db.refresh(project)

    response = client.put(
        f"/projects/{project.id}",
        json=project_payload(name="After", status="active", planned_budget="250.00"),
    )

    assert response.status_code == 200
    assert response.json()["name"] == "After"
    assert response.json()["status"] == "active"
    assert Decimal(response.json()["planned_budget"]) == Decimal("250.00")
    assert response.json()["description"] == "Refresh the public website"


def test_put_requires_a_complete_replacement(project_api):
    client, db, owner, _, _, _ = project_api
    project = Project(owner_id=owner.id, name="Keep", planned_budget=Decimal("100.00"))
    db.add(project)
    db.commit()
    db.refresh(project)

    response = client.put(
        f"/projects/{project.id}",
        json={"name": "Incomplete", "planned_budget": "200.00"},
    )

    assert response.status_code == 422
    assert db.get(Project, project.id).name == "Keep"


def test_patch_partial_update_preserves_omitted_fields(project_api):
    client, _, _, _, _, _ = project_api
    create_response = client.post("/projects/", json=project_payload(status="active"))
    project_id = create_response.json()["id"]

    response = client.patch(f"/projects/{project_id}", json={"name": "Updated name"})

    assert response.status_code == 200
    assert response.json()["name"] == "Updated name"
    assert response.json()["description"] == "Refresh the public website"
    assert response.json()["status"] == "active"
    assert Decimal(response.json()["planned_budget"]) == Decimal("12500.00")
    assert Decimal(response.json()["actual_cost"]) == Decimal("0.00")
    assert response.json()["start_date"] == "2026-01-10"
    assert response.json()["deadline"] == "2026-06-30"


@pytest.mark.parametrize(
    "patch",
    [
        {"planned_budget": "-1.00"},
        {"status": "unknown"},
        {"start_date": "2026-07-01"},
    ],
)
def test_patch_rejects_invalid_update_values(project_api, patch):
    client, _, _, _, _, _ = project_api
    create_response = client.post("/projects/", json=project_payload())
    project_id = create_response.json()["id"]

    response = client.patch(f"/projects/{project_id}", json=patch)

    assert response.status_code == 422


def test_patch_rejects_empty_payload(project_api):
    client, _, _, _, _, _ = project_api
    create_response = client.post("/projects/", json=project_payload())

    response = client.patch(f"/projects/{create_response.json()['id']}", json={})

    assert response.status_code == 422


def test_delete_project(project_api):
    client, db, owner, _, _, _ = project_api
    project = Project(owner_id=owner.id, name="Delete", planned_budget=Decimal("100.00"))
    db.add(project)
    db.commit()
    db.refresh(project)

    response = client.delete(f"/projects/{project.id}")

    assert response.status_code == 204
    assert db.get(Project, project.id) is None


def test_delete_project_with_associated_records_returns_conflict(project_api):
    client, db, owner, _, _, _ = project_api
    project = Project(owner_id=owner.id, name="In use", planned_budget=Decimal("100.00"))
    db.add(project)
    db.commit()
    db.refresh(project)
    db.add(Task(project_id=project.id, title="Dependent task"))
    db.commit()

    response = client.delete(f"/projects/{project.id}")

    assert response.status_code == 409
    assert db.get(Project, project.id) is not None
    assert db.query(Task).filter(Task.project_id == project.id).count() == 1


def test_projects_require_authentication(project_api):
    client, _, _, _, _, app = project_api
    app.dependency_overrides.pop(get_current_user)

    response = client.get("/projects/")

    assert response.status_code == 401


def test_other_users_cannot_list_or_access_project(project_api):
    client, db, owner, other_user, current_user_id, _ = project_api
    project = Project(owner_id=owner.id, name="Private", planned_budget=Decimal("100.00"))
    db.add(project)
    db.commit()
    db.refresh(project)
    current_user_id["value"] = other_user.id

    assert client.get("/projects/").json() == []
    assert client.get(f"/projects/{project.id}").status_code == 404
    assert client.put(
        f"/projects/{project.id}",
        json=project_payload(name="Stolen"),
    ).status_code == 404
    assert client.patch(
        f"/projects/{project.id}",
        json={"name": "Stolen"},
    ).status_code == 404
    assert client.delete(f"/projects/{project.id}").status_code == 404
    assert db.get(Project, project.id) is not None


def test_delete_returns_conflict_for_concurrent_foreign_key_violation(
    project_api, monkeypatch
):
    client, db, owner, _, _, _ = project_api
    project = Project(owner_id=owner.id, name="Race", planned_budget=Decimal("100.00"))
    db.add(project)
    db.commit()
    db.refresh(project)

    class ForeignKeyViolation(Exception):
        sqlstate = "23503"

    def fail_commit():
        raise IntegrityError("DELETE FROM projects", {}, ForeignKeyViolation())

    monkeypatch.setattr(db, "commit", fail_commit)

    response = client.delete(f"/projects/{project.id}")

    assert response.status_code == 409
    assert db.get(Project, project.id) is not None


def test_delete_does_not_hide_unrelated_integrity_errors(project_api, monkeypatch):
    client, db, owner, _, _, _ = project_api
    project = Project(owner_id=owner.id, name="Other error", planned_budget=Decimal("100.00"))
    db.add(project)
    db.commit()
    db.refresh(project)

    class UniqueViolation(Exception):
        sqlstate = "23505"

    def fail_commit():
        raise IntegrityError("DELETE FROM projects", {}, UniqueViolation())

    monkeypatch.setattr(db, "commit", fail_commit)

    with pytest.raises(IntegrityError):
        client.delete(f"/projects/{project.id}")

    assert db.get(Project, project.id) is not None


@pytest.mark.parametrize(
    "overrides",
    [
        {"planned_budget": "-1.00"},
        {"status": "unknown"},
        {"start_date": "2026-06-30", "deadline": "2026-01-10"},
    ],
)
def test_create_project_rejects_invalid_values(project_api, overrides):
    client, *_ = project_api

    response = client.post("/projects/", json=project_payload(**overrides))

    assert response.status_code == 422
