from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.api.deps import get_current_user, get_db
from app.api.routes.projects import project_ownership_schema_guard
from app.models.project import Project
from app.models.user import User
from app.schemas.evm import EVMResponse
from app.services.evm import EVM_ASSUMPTIONS, EVM_LIMITATIONS, calculate_evm_metrics


router = APIRouter(
    tags=["EVM"],
    dependencies=[
        Depends(get_current_user),
        Depends(project_ownership_schema_guard),
    ],
)


@router.get("/projects/{project_id}/evm", response_model=EVMResponse)
def get_project_evm(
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

    metrics = calculate_evm_metrics(
        bac=project.planned_budget,
        pv=None,
        ev=None,
        ac=project.actual_cost,
    )

    return {
        "project_id": project.id,
        "metrics": metrics,
        "assumptions": list(EVM_ASSUMPTIONS),
        "limitations": list(EVM_LIMITATIONS),
    }
