from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.api.deps import get_current_user, get_db
from app.api.routes.projects import project_ownership_schema_guard
from app.models.project import Project
from app.models.user import User
from app.schemas.analytics import ProjectAnalyticsResponse
from app.services.analytics import build_project_analytics


router = APIRouter(
    tags=["Analytics"],
    dependencies=[
        Depends(get_current_user),
        Depends(project_ownership_schema_guard),
    ],
)


@router.get(
    "/projects/{project_id}/analytics",
    response_model=ProjectAnalyticsResponse,
)
def get_project_analytics(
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
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Project not found",
        )

    return build_project_analytics(db, project)
