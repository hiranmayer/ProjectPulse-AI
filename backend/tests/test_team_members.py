import os
from decimal import Decimal

import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

os.environ["DATABASE_URL"] = "sqlite://"
os.environ.setdefault("JWT_SECRET_KEY", "test-only-team-member-secret")

from app.api.deps import get_current_user, get_db
from app.api.routes.team_members import router as team_members_router
from app.database.connection import Base
from app.models.project import Project
from app.models.team_member import TeamMember
from app.models.user import User


@pytest.fixture
def team_member_api():
    test_engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    Base.metadata.create_all(bind=test_engine)
    test_session_factory = sessionmaker(bind=test_engine, autoflush=False, autocommit=False)
    db = test_session_factory()
    owner = User(name="Owner", email="team-owner@example.com", hashed_password="hashed")
    other_user = User(name="Other", email="team-other@example.com", hashed_password="hashed")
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
    app.include_router(team_members_router)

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


def member_payload(**overrides):
    payload = {
        "name": "Alex Morgan",
        "role": "Backend Engineer",
        "hourly_rate": "85.50",
        "availability_hours": "32.00",
        "skills": "Python, SQLAlchemy, API design",
    }
    return {**payload, **overrides}


def test_create_team_member_for_owned_project(team_member_api):
    client, _, _, _, project, *_ = team_member_api

    response = client.post(
        f"/projects/{project.id}/team-members/",
        json=member_payload(),
    )

    assert response.status_code == 201
    assert response.json()["project_id"] == project.id
    assert response.json()["name"] == "Alex Morgan"
    assert Decimal(response.json()["hourly_rate"]) == Decimal("85.50")
    assert Decimal(response.json()["availability_hours"]) == Decimal("32.00")


def test_create_member_uses_model_defaults(team_member_api):
    client, _, _, _, project, *_ = team_member_api

    response = client.post(
        f"/projects/{project.id}/team-members/",
        json={"name": "Default Member"},
    )

    assert response.status_code == 201
    assert Decimal(response.json()["hourly_rate"]) == Decimal("0")
    assert Decimal(response.json()["availability_hours"]) == Decimal("40")


def test_list_members_for_owned_project(team_member_api):
    client, db, _, _, project, *_ = team_member_api
    db.add_all(
        [
            TeamMember(project_id=project.id, name="Ari"),
            TeamMember(project_id=project.id, name="Sam"),
        ]
    )
    db.commit()

    response = client.get(f"/projects/{project.id}/team-members/")

    assert response.status_code == 200
    assert [member["name"] for member in response.json()] == ["Ari", "Sam"]


def test_get_member_owned_by_current_user(team_member_api):
    client, db, _, _, project, *_ = team_member_api
    member = TeamMember(project_id=project.id, name="Retrieve Member")
    db.add(member)
    db.commit()
    db.refresh(member)

    response = client.get(f"/team-members/{member.id}")

    assert response.status_code == 200
    assert response.json()["id"] == member.id


def test_put_replaces_member_fields_and_project(team_member_api):
    client, db, _, _, project, *_ = team_member_api
    member = TeamMember(
        project_id=project.id,
        name="Before",
        hourly_rate=Decimal("40.00"),
        availability_hours=Decimal("20.00"),
    )
    db.add(member)
    db.commit()
    db.refresh(member)

    response = client.put(
        f"/team-members/{member.id}",
        json=member_payload(project_id=project.id, name="After"),
    )

    assert response.status_code == 200
    assert response.json()["name"] == "After"
    assert response.json()["role"] == "Backend Engineer"
    assert Decimal(response.json()["hourly_rate"]) == Decimal("85.50")
    assert response.json()["project_id"] == project.id


@pytest.mark.parametrize(
    "overrides",
    [
        {"role": "x" * 101},
        {"skills": "x" * 501},
    ],
)
def test_put_rejects_overlong_member_text(team_member_api, overrides):
    client, db, _, _, project, *_ = team_member_api
    member = TeamMember(project_id=project.id, name="Length Check")
    db.add(member)
    db.commit()
    db.refresh(member)

    response = client.put(
        f"/team-members/{member.id}",
        json=member_payload(project_id=project.id, **overrides),
    )

    assert response.status_code == 422


def test_patch_preserves_omitted_member_fields(team_member_api):
    client, db, _, _, project, *_ = team_member_api
    member = TeamMember(
        project_id=project.id,
        name="Before",
        role="Designer",
        hourly_rate=Decimal("70.00"),
        availability_hours=Decimal("24.00"),
        skills="Research, Figma",
    )
    db.add(member)
    db.commit()
    db.refresh(member)

    response = client.patch(f"/team-members/{member.id}", json={"name": "After"})

    assert response.status_code == 200
    assert response.json()["name"] == "After"
    assert response.json()["role"] == "Designer"
    assert Decimal(response.json()["hourly_rate"]) == Decimal("70.00")
    assert Decimal(response.json()["availability_hours"]) == Decimal("24.00")
    assert response.json()["skills"] == "Research, Figma"


def test_delete_team_member(team_member_api):
    client, db, _, _, project, *_ = team_member_api
    member = TeamMember(project_id=project.id, name="Delete Member")
    db.add(member)
    db.commit()
    db.refresh(member)

    response = client.delete(f"/team-members/{member.id}")

    assert response.status_code == 204
    assert db.get(TeamMember, member.id) is None


@pytest.mark.parametrize(
    "overrides",
    [
        {"name": "   "},
        {"name": "x" * 121},
        {"role": "x" * 101},
        {"hourly_rate": "-0.01"},
        {"hourly_rate": "1.234"},
        {"availability_hours": "-1"},
        {"skills": "x" * 501},
    ],
)
def test_create_rejects_invalid_member_data(team_member_api, overrides):
    client, _, _, _, project, *_ = team_member_api

    response = client.post(
        f"/projects/{project.id}/team-members/",
        json=member_payload(**overrides),
    )

    assert response.status_code == 422


def test_empty_patch_and_invalid_patch_return_422(team_member_api):
    client, db, _, _, project, *_ = team_member_api
    member = TeamMember(project_id=project.id, name="Patch Member")
    db.add(member)
    db.commit()
    db.refresh(member)

    assert client.patch(f"/team-members/{member.id}", json={}).status_code == 422
    assert client.patch(
        f"/team-members/{member.id}",
        json={"hourly_rate": None},
    ).status_code == 422
    assert client.patch(
        f"/team-members/{member.id}",
        json={"availability_hours": "-1"},
    ).status_code == 422


def test_nonexistent_project_and_member_return_404(team_member_api):
    client, *_ = team_member_api

    assert client.get("/projects/9999/team-members/").status_code == 404
    assert client.post(
        "/projects/9999/team-members/",
        json=member_payload(),
    ).status_code == 404
    assert client.get("/team-members/9999").status_code == 404
    assert client.put(
        "/team-members/9999",
        json=member_payload(project_id=1),
    ).status_code == 404
    assert client.patch("/team-members/9999", json={"name": "Missing"}).status_code == 404
    assert client.delete("/team-members/9999").status_code == 404


def test_team_member_routes_require_authentication(team_member_api):
    client, _, _, _, project, _, _, app = team_member_api
    app.dependency_overrides.pop(get_current_user)

    response = client.get(f"/projects/{project.id}/team-members/")

    assert response.status_code == 401


def test_user_cannot_access_another_users_project_members(team_member_api):
    client, db, _, other_user, _, other_project, current_user_id, _ = team_member_api
    member = TeamMember(project_id=other_project.id, name="Private Member")
    db.add(member)
    db.commit()
    db.refresh(member)

    assert client.get(f"/projects/{other_project.id}/team-members/").status_code == 404
    assert client.get(f"/team-members/{member.id}").status_code == 404
    assert client.put(
        f"/team-members/{member.id}",
        json=member_payload(project_id=other_project.id),
    ).status_code == 404
    assert client.patch(
        f"/team-members/{member.id}",
        json={"name": "Unauthorized"},
    ).status_code == 404
    assert client.delete(f"/team-members/{member.id}").status_code == 404

    current_user_id["value"] = other_user.id
    assert client.get(f"/team-members/{member.id}").status_code == 200


def test_user_cannot_create_member_under_another_users_project(team_member_api):
    client, db, _, _, _, other_project, *_ = team_member_api

    response = client.post(
        f"/projects/{other_project.id}/team-members/",
        json=member_payload(),
    )

    assert response.status_code == 404
    assert db.query(TeamMember).filter(TeamMember.project_id == other_project.id).count() == 0


def test_user_cannot_move_member_to_another_users_project(team_member_api):
    client, db, _, _, project, other_project, *_ = team_member_api
    member = TeamMember(project_id=project.id, name="Owned Member")
    db.add(member)
    db.commit()
    db.refresh(member)

    response = client.patch(
        f"/team-members/{member.id}",
        json={"project_id": other_project.id},
    )

    assert response.status_code == 404
    assert db.get(TeamMember, member.id).project_id == project.id
