import sqlite3
from collections.abc import Iterator

from fastapi import APIRouter, Depends, HTTPException, Response, status
from pydantic import ValidationError
from sqlalchemy.exc import DBAPIError, IntegrityError
from sqlalchemy.orm import Session

from app.api.deps import get_current_user, get_db
from app.models.expense import Expense
from app.models.project import Project
from app.models.risk import Risk
from app.models.task import Task
from app.models.team_member import TeamMember
from app.models.user import User
from app.schemas.project import (
    ProjectCreate,
    ProjectFields,
    ProjectPatch,
    ProjectResponse,
    ProjectUpdate,
)

def is_foreign_key_violation(error: IntegrityError) -> bool:
    original_error = error.orig
    sqlstate = getattr(original_error, "sqlstate", None) or getattr(
        original_error, "pgcode", None
    )
    sqlite_error_code = getattr(original_error, "sqlite_errorcode", None)
    return (
        sqlstate == "23503"
        or sqlite_error_code == sqlite3.SQLITE_CONSTRAINT_FOREIGNKEY
    )


def is_missing_project_owner_column(error: DBAPIError) -> bool:
    original_error = error.orig
    sqlstate = getattr(original_error, "sqlstate", None) or getattr(
        original_error, "pgcode", None
    )
    statement = (error.statement or "").lower()

    if sqlstate == "42703":
        column_name = getattr(getattr(original_error, "diag", None), "column_name", None)
        return column_name == "owner_id" or (
            column_name is None and "owner_id" in statement and "projects" in statement
        )

    if isinstance(original_error, sqlite3.OperationalError):
        message = " ".join(str(original_error).lower().split())
        return (
            "no such column: projects.owner_id" in message
            or "no such column: owner_id" in message
            or "table projects has no column named owner_id" in message
        )

    return False


def project_ownership_schema_guard(db: Session = Depends(get_db)) -> Iterator[None]:
    try:
        yield
    except DBAPIError as exc:
        db.rollback()
        if is_missing_project_owner_column(exc):
            raise HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                detail="Project ownership schema is not ready; contact an administrator.",
            ) from exc
        raise


router = APIRouter(
    prefix="/projects",
    tags=["Projects"],
    dependencies=[Depends(project_ownership_schema_guard)],
)


@router.post("/", response_model=ProjectResponse, status_code=status.HTTP_201_CREATED)
def create_project(
    project_data: ProjectCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    project = Project(**project_data.model_dump(), owner_id=current_user.id)
    db.add(project)
    db.commit()
    db.refresh(project)
    return project


@router.patch("/{project_id}", response_model=ProjectResponse)
def patch_project(
    project_id: int,
    project_data: ProjectPatch,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    project = (
        db.query(Project)
        .filter(Project.id == project_id, Project.owner_id == current_user.id)
        .first()
    )
    if project is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Project not found")

    project_values = {
        "name": project.name,
        "description": project.description,
        "status": project.status,
        "planned_budget": project.planned_budget,
        "actual_cost": project.actual_cost,
        "start_date": project.start_date,
        "deadline": project.deadline,
    }
    project_values.update(project_data.model_dump(exclude_unset=True))

    try:
        validated_project = ProjectFields.model_validate(project_values)
    except ValidationError as exc:
        errors = [
            {"loc": error["loc"], "msg": error["msg"], "type": error["type"]}
            for error in exc.errors()
        ]
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            detail=errors,
        ) from exc

    for field, value in validated_project.model_dump().items():
        setattr(project, field, value)

    db.commit()
    db.refresh(project)
    return project


@router.get("/", response_model=list[ProjectResponse])
def list_projects(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return (
        db.query(Project)
        .filter(Project.owner_id == current_user.id)
        .order_by(Project.id)
        .all()
    )


@router.get("/{project_id}", response_model=ProjectResponse)
def get_project(
    project_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    project = (
        db.query(Project)
        .filter(Project.id == project_id, Project.owner_id == current_user.id)
        .first()
    )
    if project is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Project not found")
    return project


@router.put("/{project_id}", response_model=ProjectResponse)
def update_project(
    project_id: int,
    project_data: ProjectUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    project = (
        db.query(Project)
        .filter(Project.id == project_id, Project.owner_id == current_user.id)
        .first()
    )
    if project is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Project not found")

    for field, value in project_data.model_dump().items():
        setattr(project, field, value)

    db.commit()
    db.refresh(project)
    return project


@router.delete("/{project_id}", status_code=status.HTTP_204_NO_CONTENT, response_class=Response)
def delete_project(
    project_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    project = (
        db.query(Project)
        .filter(Project.id == project_id, Project.owner_id == current_user.id)
        .first()
    )
    if project is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Project not found")

    dependent_models = (Task, TeamMember, Expense, Risk)
    if any(
        db.query(model.id).filter(model.project_id == project.id).first() is not None
        for model in dependent_models
    ):
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Project cannot be deleted while it has associated records",
        )

    db.delete(project)
    try:
        db.commit()
    except IntegrityError as exc:
        db.rollback()
        if is_foreign_key_violation(exc):
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="Project cannot be deleted while it has associated records",
            ) from exc
        raise

    return Response(status_code=status.HTTP_204_NO_CONTENT)
