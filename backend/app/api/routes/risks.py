from fastapi import APIRouter, Depends, HTTPException, Response, status
from pydantic import ValidationError
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.api.deps import get_current_user, get_db
from app.api.routes.projects import (
    is_foreign_key_violation,
    project_ownership_schema_guard,
)
from app.models.project import Project
from app.models.risk import Risk
from app.models.user import User
from app.schemas.risk import RiskCreate, RiskFields, RiskPatch, RiskResponse, RiskUpdate

router = APIRouter(
    tags=["Risks"],
    dependencies=[
        Depends(get_current_user),
        Depends(project_ownership_schema_guard),
    ],
)


def get_owned_project_or_404(
    db: Session,
    project_id: int,
    user_id: int,
) -> Project:
    project = (
        db.query(Project)
        .filter(Project.id == project_id, Project.owner_id == user_id)
        .first()
    )
    if project is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Project not found")
    return project


def get_owned_risk_or_404(db: Session, risk_id: int, user_id: int) -> Risk:
    risk = (
        db.query(Risk)
        .join(Project, Risk.project_id == Project.id)
        .filter(Risk.id == risk_id, Project.owner_id == user_id)
        .first()
    )
    if risk is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Risk not found")
    return risk


def validate_patch_values(risk: Risk, changes: dict) -> RiskFields:
    risk_values = {
        "title": risk.title,
        "description": risk.description,
        "probability": risk.probability,
        "impact": risk.impact,
        "mitigation_plan": risk.mitigation_plan,
        "status": risk.status,
    }
    risk_values.update({key: value for key, value in changes.items() if key != "project_id"})

    try:
        return RiskFields.model_validate(risk_values)
    except ValidationError as exc:
        errors = [
            {"loc": error["loc"], "msg": error["msg"], "type": error["type"]}
            for error in exc.errors()
        ]
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            detail=errors,
        ) from exc


def commit_risk(db: Session) -> None:
    try:
        db.commit()
    except IntegrityError as exc:
        db.rollback()
        if is_foreign_key_violation(exc):
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Project not found",
            ) from exc
        raise


@router.get(
    "/projects/{project_id}/risks/",
    response_model=list[RiskResponse],
)
def list_project_risks(
    project_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    get_owned_project_or_404(db, project_id, current_user.id)
    return (
        db.query(Risk)
        .filter(Risk.project_id == project_id)
        .order_by(Risk.id)
        .all()
    )


@router.post(
    "/projects/{project_id}/risks/",
    response_model=RiskResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_project_risk(
    project_id: int,
    risk_data: RiskCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    get_owned_project_or_404(db, project_id, current_user.id)
    risk = Risk(project_id=project_id, **risk_data.model_dump())
    db.add(risk)
    commit_risk(db)
    db.refresh(risk)
    return risk


@router.get("/risks/{risk_id}", response_model=RiskResponse)
def get_risk(
    risk_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return get_owned_risk_or_404(db, risk_id, current_user.id)


@router.put("/risks/{risk_id}", response_model=RiskResponse)
def update_risk(
    risk_id: int,
    risk_data: RiskUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    risk = get_owned_risk_or_404(db, risk_id, current_user.id)
    get_owned_project_or_404(db, risk_data.project_id, current_user.id)

    for field, value in risk_data.model_dump().items():
        setattr(risk, field, value)

    commit_risk(db)
    db.refresh(risk)
    return risk


@router.patch("/risks/{risk_id}", response_model=RiskResponse)
def patch_risk(
    risk_id: int,
    risk_data: RiskPatch,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    risk = get_owned_risk_or_404(db, risk_id, current_user.id)
    changes = risk_data.model_dump(exclude_unset=True)

    if "project_id" in changes:
        get_owned_project_or_404(db, changes["project_id"], current_user.id)

    validated_risk = validate_patch_values(risk, changes)
    for field, value in validated_risk.model_dump().items():
        setattr(risk, field, value)
    if "project_id" in changes:
        risk.project_id = changes["project_id"]

    commit_risk(db)
    db.refresh(risk)
    return risk


@router.delete(
    "/risks/{risk_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    response_class=Response,
)
def delete_risk(
    risk_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    risk = get_owned_risk_or_404(db, risk_id, current_user.id)
    db.delete(risk)
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)
