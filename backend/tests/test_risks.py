import os
from decimal import Decimal

import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

os.environ["DATABASE_URL"] = "sqlite://"
os.environ.setdefault("JWT_SECRET_KEY", "test-only-risk-secret")

from app.api.deps import get_current_user, get_db
from app.api.routes.risks import router as risks_router
from app.database.connection import Base
from app.models.project import Project
from app.models.risk import Risk
from app.models.user import User


@pytest.fixture
def risk_api():
    test_engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    Base.metadata.create_all(bind=test_engine)
    test_session_factory = sessionmaker(bind=test_engine, autoflush=False, autocommit=False)
    db = test_session_factory()
    owner = User(name="Owner", email="risk-owner@example.com", hashed_password="hashed")
    other_user = User(name="Other", email="risk-other@example.com", hashed_password="hashed")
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
    app.include_router(risks_router)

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


def risk_payload(**overrides):
    payload = {
        "title": "Third-party API outage",
        "description": "A provider outage could interrupt release workflows.",
        "probability": "35.00",
        "impact": "high",
        "mitigation_plan": "Add retries and document a provider fallback.",
        "status": "open",
    }
    return {**payload, **overrides}


def test_create_risk_for_owned_project(risk_api):
    client, _, _, _, project, *_ = risk_api

    response = client.post(
        f"/projects/{project.id}/risks/",
        json=risk_payload(),
    )

    assert response.status_code == 201
    assert response.json()["project_id"] == project.id
    assert response.json()["title"] == "Third-party API outage"
    assert Decimal(response.json()["probability"]) == Decimal("35.00")
    assert response.json()["impact"] == "high"
    assert response.json()["status"] == "open"


def test_create_risk_uses_model_defaults_and_allows_freeform_strings(risk_api):
    client, _, _, _, project, *_ = risk_api

    response = client.post(
        f"/projects/{project.id}/risks/",
        json={
            "title": "Vendor contract ambiguity",
            "impact": "critical-ish",
            "status": "under_review",
        },
    )

    assert response.status_code == 201
    assert Decimal(response.json()["probability"]) == Decimal("0")
    assert response.json()["impact"] == "critical-ish"
    assert response.json()["status"] == "under_review"


def test_list_risks_for_owned_project(risk_api):
    client, db, _, _, project, *_ = risk_api
    db.add_all(
        [
            Risk(project_id=project.id, title="First"),
            Risk(project_id=project.id, title="Second"),
        ]
    )
    db.commit()

    response = client.get(f"/projects/{project.id}/risks/")

    assert response.status_code == 200
    assert [risk["title"] for risk in response.json()] == ["First", "Second"]


def test_get_risk_owned_by_current_user(risk_api):
    client, db, _, _, project, *_ = risk_api
    risk = Risk(project_id=project.id, title="Retrieve this risk")
    db.add(risk)
    db.commit()
    db.refresh(risk)

    response = client.get(f"/risks/{risk.id}")

    assert response.status_code == 200
    assert response.json()["id"] == risk.id


def test_put_replaces_risk_fields_and_project(risk_api):
    client, db, _, _, project, *_ = risk_api
    risk = Risk(project_id=project.id, title="Before")
    db.add(risk)
    db.commit()
    db.refresh(risk)

    response = client.put(
        f"/risks/{risk.id}",
        json=risk_payload(project_id=project.id, title="After"),
    )

    assert response.status_code == 200
    assert response.json()["title"] == "After"
    assert response.json()["description"] == "A provider outage could interrupt release workflows."
    assert Decimal(response.json()["probability"]) == Decimal("35.00")
    assert response.json()["project_id"] == project.id


def test_put_requires_complete_risk_replacement(risk_api):
    client, db, _, _, project, *_ = risk_api
    risk = Risk(project_id=project.id, title="Keep this")
    db.add(risk)
    db.commit()
    db.refresh(risk)

    response = client.put(
        f"/risks/{risk.id}",
        json={"project_id": project.id, "title": "Incomplete replacement"},
    )

    assert response.status_code == 422
    assert db.get(Risk, risk.id).title == "Keep this"


def test_patch_preserves_omitted_risk_fields(risk_api):
    client, db, _, _, project, *_ = risk_api
    risk = Risk(
        project_id=project.id,
        title="Before",
        description="Keep the description",
        probability=Decimal("42.00"),
        impact="high",
        mitigation_plan="Keep the mitigation",
        status="open",
    )
    db.add(risk)
    db.commit()
    db.refresh(risk)

    response = client.patch(f"/risks/{risk.id}", json={"title": "After"})

    assert response.status_code == 200
    assert response.json()["title"] == "After"
    assert response.json()["description"] == "Keep the description"
    assert Decimal(response.json()["probability"]) == Decimal("42.00")
    assert response.json()["impact"] == "high"
    assert response.json()["mitigation_plan"] == "Keep the mitigation"
    assert response.json()["status"] == "open"


def test_delete_risk(risk_api):
    client, db, _, _, project, *_ = risk_api
    risk = Risk(project_id=project.id, title="Delete this risk")
    db.add(risk)
    db.commit()
    db.refresh(risk)

    response = client.delete(f"/risks/{risk.id}")

    assert response.status_code == 204
    assert db.get(Risk, risk.id) is None


@pytest.mark.parametrize(
    "overrides",
    [
        {"title": "   "},
        {"title": "x" * 151},
        {"description": "x" * 5001},
        {"probability": "-0.01"},
        {"probability": "1.234"},
        {"probability": "1000.00"},
        {"impact": ""},
        {"impact": "x" * 31},
        {"mitigation_plan": "x" * 5001},
        {"status": ""},
        {"status": "x" * 31},
    ],
)
def test_create_rejects_invalid_risk_fields(risk_api, overrides):
    client, _, _, _, project, *_ = risk_api

    response = client.post(
        f"/projects/{project.id}/risks/",
        json=risk_payload(**overrides),
    )

    assert response.status_code == 422


def test_empty_patch_and_invalid_patch_return_422(risk_api):
    client, db, _, _, project, *_ = risk_api
    risk = Risk(project_id=project.id, title="Validate patches")
    db.add(risk)
    db.commit()
    db.refresh(risk)

    assert client.patch(f"/risks/{risk.id}", json={}).status_code == 422
    assert client.patch(f"/risks/{risk.id}", json={"probability": None}).status_code == 422
    assert client.patch(f"/risks/{risk.id}", json={"status": " "}).status_code == 422


def test_nonexistent_project_and_risk_return_404(risk_api):
    client, *_ = risk_api

    assert client.get("/projects/9999/risks/").status_code == 404
    assert client.post("/projects/9999/risks/", json=risk_payload()).status_code == 404
    assert client.get("/risks/9999").status_code == 404
    assert client.put("/risks/9999", json=risk_payload(project_id=1)).status_code == 404
    assert client.patch("/risks/9999", json={"title": "Missing"}).status_code == 404
    assert client.delete("/risks/9999").status_code == 404


def test_risk_routes_require_authentication(risk_api):
    client, _, _, _, project, _, _, app = risk_api
    app.dependency_overrides.pop(get_current_user)

    response = client.get(f"/projects/{project.id}/risks/")

    assert response.status_code == 401


def test_user_cannot_access_another_users_risks(risk_api):
    client, db, _, other_user, _, other_project, current_user_id, _ = risk_api
    risk = Risk(project_id=other_project.id, title="Private risk")
    db.add(risk)
    db.commit()
    db.refresh(risk)

    assert client.get(f"/projects/{other_project.id}/risks/").status_code == 404
    assert client.get(f"/risks/{risk.id}").status_code == 404
    assert client.put(
        f"/risks/{risk.id}",
        json=risk_payload(project_id=other_project.id),
    ).status_code == 404
    assert client.patch(f"/risks/{risk.id}", json={"title": "Unauthorized"}).status_code == 404
    assert client.delete(f"/risks/{risk.id}").status_code == 404

    current_user_id["value"] = other_user.id
    assert client.get(f"/risks/{risk.id}").status_code == 200


def test_user_cannot_create_or_move_risks_to_another_users_project(risk_api):
    client, db, _, _, project, other_project, *_ = risk_api
    create_response = client.post(
        f"/projects/{other_project.id}/risks/",
        json=risk_payload(),
    )
    risk = Risk(project_id=project.id, title="Owned risk")
    db.add(risk)
    db.commit()
    db.refresh(risk)
    move_response = client.patch(
        f"/risks/{risk.id}",
        json={"project_id": other_project.id},
    )

    assert create_response.status_code == 404
    assert move_response.status_code == 404
    assert db.query(Risk).filter(Risk.project_id == other_project.id).count() == 0
    assert db.get(Risk, risk.id).project_id == project.id
