from fastapi import APIRouter, Depends, HTTPException, Response, status
from pydantic import ValidationError
from sqlalchemy.orm import Session

from app.api.deps import get_current_user, get_db
from app.api.routes.projects import project_ownership_schema_guard
from app.models.project import Project
from app.models.team_member import TeamMember
from app.models.user import User
from app.schemas.team_member import (
    TeamMemberCreate,
    TeamMemberFields,
    TeamMemberPatch,
    TeamMemberResponse,
    TeamMemberUpdate,
)

router = APIRouter(
    tags=["Team Members"],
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


def get_owned_member_or_404(
    db: Session,
    member_id: int,
    user_id: int,
) -> TeamMember:
    member = (
        db.query(TeamMember)
        .join(Project, TeamMember.project_id == Project.id)
        .filter(TeamMember.id == member_id, Project.owner_id == user_id)
        .first()
    )
    if member is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Team member not found",
        )
    return member


def validate_patch_values(member: TeamMember, changes: dict) -> TeamMemberFields:
    member_values = {
        "name": member.name,
        "role": member.role,
        "hourly_rate": member.hourly_rate,
        "availability_hours": member.availability_hours,
        "skills": member.skills,
    }
    member_values.update({key: value for key, value in changes.items() if key != "project_id"})

    try:
        return TeamMemberFields.model_validate(member_values)
    except ValidationError as exc:
        errors = [
            {"loc": error["loc"], "msg": error["msg"], "type": error["type"]}
            for error in exc.errors()
        ]
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            detail=errors,
        ) from exc


@router.get(
    "/projects/{project_id}/team-members/",
    response_model=list[TeamMemberResponse],
)
def list_project_team_members(
    project_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    get_owned_project_or_404(db, project_id, current_user.id)
    return (
        db.query(TeamMember)
        .filter(TeamMember.project_id == project_id)
        .order_by(TeamMember.id)
        .all()
    )


@router.post(
    "/projects/{project_id}/team-members/",
    response_model=TeamMemberResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_project_team_member(
    project_id: int,
    member_data: TeamMemberCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    get_owned_project_or_404(db, project_id, current_user.id)
    member = TeamMember(project_id=project_id, **member_data.model_dump())
    db.add(member)
    db.commit()
    db.refresh(member)
    return member


@router.get("/team-members/{member_id}", response_model=TeamMemberResponse)
def get_team_member(
    member_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return get_owned_member_or_404(db, member_id, current_user.id)


@router.put("/team-members/{member_id}", response_model=TeamMemberResponse)
def update_team_member(
    member_id: int,
    member_data: TeamMemberUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    member = get_owned_member_or_404(db, member_id, current_user.id)
    get_owned_project_or_404(db, member_data.project_id, current_user.id)

    for field, value in member_data.model_dump().items():
        setattr(member, field, value)

    db.commit()
    db.refresh(member)
    return member


@router.patch("/team-members/{member_id}", response_model=TeamMemberResponse)
def patch_team_member(
    member_id: int,
    member_data: TeamMemberPatch,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    member = get_owned_member_or_404(db, member_id, current_user.id)
    changes = member_data.model_dump(exclude_unset=True)

    if "project_id" in changes:
        get_owned_project_or_404(db, changes["project_id"], current_user.id)

    validated_member = validate_patch_values(member, changes)
    for field, value in validated_member.model_dump().items():
        setattr(member, field, value)
    if "project_id" in changes:
        member.project_id = changes["project_id"]

    db.commit()
    db.refresh(member)
    return member


@router.delete(
    "/team-members/{member_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    response_class=Response,
)
def delete_team_member(
    member_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    member = get_owned_member_or_404(db, member_id, current_user.id)
    db.delete(member)
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)
