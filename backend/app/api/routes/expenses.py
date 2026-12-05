from fastapi import APIRouter, Depends, HTTPException, Response, status
from pydantic import ValidationError
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.api.deps import get_current_user, get_db
from app.api.routes.projects import (
    is_foreign_key_violation,
    project_ownership_schema_guard,
)
from app.models.expense import Expense
from app.models.project import Project
from app.models.user import User
from app.schemas.expense import (
    ExpenseCreate,
    ExpenseFields,
    ExpensePatch,
    ExpenseResponse,
    ExpenseUpdate,
)

router = APIRouter(
    tags=["Expenses"],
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


def get_owned_expense_or_404(
    db: Session,
    expense_id: int,
    user_id: int,
) -> Expense:
    expense = (
        db.query(Expense)
        .join(Project, Expense.project_id == Project.id)
        .filter(Expense.id == expense_id, Project.owner_id == user_id)
        .first()
    )
    if expense is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Expense not found")
    return expense


def validate_patch_values(expense: Expense, changes: dict) -> ExpenseFields:
    expense_values = {
        "category": expense.category,
        "description": expense.description,
        "amount": expense.amount,
        "expense_date": expense.expense_date,
    }
    expense_values.update({key: value for key, value in changes.items() if key != "project_id"})

    try:
        return ExpenseFields.model_validate(expense_values)
    except ValidationError as exc:
        errors = [
            {"loc": error["loc"], "msg": error["msg"], "type": error["type"]}
            for error in exc.errors()
        ]
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            detail=errors,
        ) from exc


def commit_expense(db: Session) -> None:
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
    "/projects/{project_id}/expenses/",
    response_model=list[ExpenseResponse],
)
def list_project_expenses(
    project_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    get_owned_project_or_404(db, project_id, current_user.id)
    return (
        db.query(Expense)
        .filter(Expense.project_id == project_id)
        .order_by(Expense.expense_date.desc(), Expense.id.desc())
        .all()
    )


@router.post(
    "/projects/{project_id}/expenses/",
    response_model=ExpenseResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_project_expense(
    project_id: int,
    expense_data: ExpenseCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    get_owned_project_or_404(db, project_id, current_user.id)
    expense = Expense(project_id=project_id, **expense_data.model_dump())
    db.add(expense)
    commit_expense(db)
    db.refresh(expense)
    return expense


@router.get("/expenses/{expense_id}", response_model=ExpenseResponse)
def get_expense(
    expense_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return get_owned_expense_or_404(db, expense_id, current_user.id)


@router.put("/expenses/{expense_id}", response_model=ExpenseResponse)
def update_expense(
    expense_id: int,
    expense_data: ExpenseUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    expense = get_owned_expense_or_404(db, expense_id, current_user.id)
    get_owned_project_or_404(db, expense_data.project_id, current_user.id)

    for field, value in expense_data.model_dump().items():
        setattr(expense, field, value)

    commit_expense(db)
    db.refresh(expense)
    return expense


@router.patch("/expenses/{expense_id}", response_model=ExpenseResponse)
def patch_expense(
    expense_id: int,
    expense_data: ExpensePatch,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    expense = get_owned_expense_or_404(db, expense_id, current_user.id)
    changes = expense_data.model_dump(exclude_unset=True)

    if "project_id" in changes:
        get_owned_project_or_404(db, changes["project_id"], current_user.id)

    validated_expense = validate_patch_values(expense, changes)
    for field, value in validated_expense.model_dump().items():
        setattr(expense, field, value)
    if "project_id" in changes:
        expense.project_id = changes["project_id"]

    commit_expense(db)
    db.refresh(expense)
    return expense


@router.delete(
    "/expenses/{expense_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    response_class=Response,
)
def delete_expense(
    expense_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    expense = get_owned_expense_or_404(db, expense_id, current_user.id)
    db.delete(expense)
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)
