import os
from decimal import Decimal

import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

os.environ["DATABASE_URL"] = "sqlite://"
os.environ.setdefault("JWT_SECRET_KEY", "test-only-evm-secret")

from app.api.deps import get_current_user, get_db
from app.api.routes.evm import router as evm_router
from app.database.connection import Base
from app.models.project import Project
from app.models.user import User
from app.services.evm import calculate_evm_metrics


@pytest.fixture
def evm_api():
    test_engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    Base.metadata.create_all(bind=test_engine)
    test_session_factory = sessionmaker(bind=test_engine, autoflush=False, autocommit=False)
    db = test_session_factory()
    owner = User(name="Owner", email="evm-owner@example.com", hashed_password="hashed")
    other_user = User(name="Other", email="evm-other@example.com", hashed_password="hashed")
    db.add_all([owner, other_user])
    db.commit()
    db.refresh(owner)
    db.refresh(other_user)

    owned_project = Project(
        owner_id=owner.id,
        name="Owned project",
        planned_budget=Decimal("1000.00"),
        actual_cost=Decimal("400.00"),
    )
    other_project = Project(
        owner_id=other_user.id,
        name="Other project",
        planned_budget=Decimal("2000.00"),
        actual_cost=Decimal("800.00"),
    )
    db.add_all([owned_project, other_project])
    db.commit()
    db.refresh(owned_project)
    db.refresh(other_project)
    current_user_id = {"value": owner.id}

    app = FastAPI()
    app.include_router(evm_router)

    def override_get_db():
        yield db

    def override_get_current_user():
        return db.get(User, current_user_id["value"])

    app.dependency_overrides[get_db] = override_get_db
    app.dependency_overrides[get_current_user] = override_get_current_user

    with TestClient(app) as client:
        yield client, db, owned_project, other_project, current_user_id, app

    db.close()
    Base.metadata.drop_all(bind=test_engine)
    test_engine.dispose()


def test_project_evm_returns_supported_values_and_explains_missing_baseline(evm_api):
    client, _, project, *_ = evm_api

    response = client.get(f"/projects/{project.id}/evm")

    assert response.status_code == 200
    data = response.json()
    metrics = data["metrics"]
    assert data["project_id"] == project.id
    assert Decimal(metrics["bac"]) == Decimal("1000.00")
    assert metrics["pv"] is None
    assert metrics["ev"] is None
    assert Decimal(metrics["ac"]) == Decimal("400.00")
    for metric in ("cv", "sv", "cpi", "spi", "eac", "etc", "vac"):
        assert metrics[metric] is None
    assert any("actual_cost" in item for item in data["assumptions"])
    assert any("time-phased" in item for item in data["limitations"])
    assert any("earned-value weighting" in item for item in data["limitations"])


def test_calculate_full_evm_metrics_with_supported_inputs():
    metrics = calculate_evm_metrics(
        bac=Decimal("1000.00"),
        pv=Decimal("500.00"),
        ev=Decimal("600.00"),
        ac=Decimal("400.00"),
    )

    assert metrics.bac == Decimal("1000.00")
    assert metrics.pv == Decimal("500.00")
    assert metrics.ev == Decimal("600.00")
    assert metrics.ac == Decimal("400.00")
    assert metrics.cv == Decimal("200.00")
    assert metrics.sv == Decimal("100.00")
    assert metrics.cpi == Decimal("1.5000")
    assert metrics.spi == Decimal("1.2000")
    assert metrics.eac == Decimal("666.67")
    assert metrics.etc == Decimal("266.67")
    assert metrics.vac == Decimal("333.33")


@pytest.mark.parametrize(
    ("pv", "ac", "expected_cpi", "expected_spi"),
    [
        (Decimal("0.00"), Decimal("400.00"), Decimal("1.0000"), None),
        (Decimal("500.00"), Decimal("0.00"), None, Decimal("0.8000")),
        (Decimal("0.00"), Decimal("0.00"), None, None),
    ],
)
def test_zero_denominators_return_null_ratios(pv, ac, expected_cpi, expected_spi):
    metrics = calculate_evm_metrics(
        bac=Decimal("1000.00"),
        pv=pv,
        ev=Decimal("400.00"),
        ac=ac,
    )

    assert metrics.cpi == expected_cpi
    assert metrics.spi == expected_spi
    if expected_cpi is None:
        assert metrics.eac is None
        assert metrics.etc is None
        assert metrics.vac is None


def test_unavailable_baseline_values_propagate_null_metrics():
    metrics = calculate_evm_metrics(
        bac=Decimal("1000.00"),
        pv=None,
        ev=None,
        ac=Decimal("400.00"),
    )

    assert metrics.bac == Decimal("1000.00")
    assert metrics.ac == Decimal("400.00")
    assert metrics.pv is None
    assert metrics.ev is None
    assert metrics.cv is None
    assert metrics.sv is None
    assert metrics.cpi is None
    assert metrics.spi is None
    assert metrics.eac is None
    assert metrics.etc is None
    assert metrics.vac is None


def test_evm_rounds_money_to_cents_and_ratios_to_four_places():
    metrics = calculate_evm_metrics(
        bac=Decimal("1000.005"),
        pv=Decimal("333.33"),
        ev=Decimal("500.00"),
        ac=Decimal("333.33"),
    )

    assert metrics.bac == Decimal("1000.01")
    assert metrics.cv == Decimal("166.67")
    assert metrics.sv == Decimal("166.67")
    assert metrics.cpi == Decimal("1.5000")
    assert metrics.spi == Decimal("1.5000")
    assert metrics.eac == Decimal("666.67")


def test_evm_requires_authentication(evm_api):
    client, _, project, _, _, app = evm_api
    app.dependency_overrides.pop(get_current_user)

    response = client.get(f"/projects/{project.id}/evm")

    assert response.status_code == 401


def test_evm_hides_other_users_projects_and_returns_404_for_missing_projects(evm_api):
    client, _, _, other_project, _, _ = evm_api

    assert client.get(f"/projects/{other_project.id}/evm").status_code == 404
    assert client.get("/projects/9999/evm").status_code == 404
