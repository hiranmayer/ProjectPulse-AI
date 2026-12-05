from datetime import date
from decimal import Decimal
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator


TaskStatus = Literal["pending", "in_progress", "completed", "blocked", "cancelled"]
TaskPriority = Literal["low", "medium", "high", "urgent"]


class TaskFields(BaseModel):
    model_config = ConfigDict(extra="forbid")

    title: str = Field(min_length=1, max_length=150)
    description: str | None = None
    status: TaskStatus = "pending"
    priority: TaskPriority = "medium"
    estimated_hours: Decimal = Field(
        default=Decimal("0"),
        ge=0,
        max_digits=8,
        decimal_places=2,
    )
    actual_hours: Decimal = Field(
        default=Decimal("0"),
        ge=0,
        max_digits=8,
        decimal_places=2,
    )
    start_date: date | None = None
    due_date: date | None = None

    @field_validator("title")
    @classmethod
    def validate_title(cls, value: str) -> str:
        value = value.strip()
        if not value:
            raise ValueError("Task title cannot be blank")
        return value

    @model_validator(mode="after")
    def validate_dates(self) -> "TaskFields":
        if self.start_date and self.due_date and self.due_date < self.start_date:
            raise ValueError("Due date cannot be before the start date")
        return self


class TaskCreate(TaskFields):
    pass


class TaskUpdate(TaskFields):
    project_id: int = Field(gt=0)
    description: str | None
    status: TaskStatus
    priority: TaskPriority
    estimated_hours: Decimal = Field(ge=0, max_digits=8, decimal_places=2)
    actual_hours: Decimal = Field(ge=0, max_digits=8, decimal_places=2)
    start_date: date | None
    due_date: date | None


class TaskPatch(BaseModel):
    model_config = ConfigDict(extra="forbid")

    project_id: int | None = None
    title: str | None = None
    description: str | None = None
    status: TaskStatus | None = None
    priority: TaskPriority | None = None
    estimated_hours: Decimal | None = Field(
        default=None,
        ge=0,
        max_digits=8,
        decimal_places=2,
    )
    actual_hours: Decimal | None = Field(
        default=None,
        ge=0,
        max_digits=8,
        decimal_places=2,
    )
    start_date: date | None = None
    due_date: date | None = None

    @model_validator(mode="after")
    def validate_has_changes(self) -> "TaskPatch":
        if not self.model_fields_set:
            raise ValueError("At least one task field must be provided")
        if "project_id" in self.model_fields_set and self.project_id is None:
            raise ValueError("Project ID cannot be null")
        return self


class TaskResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True, extra="forbid")

    id: int
    project_id: int
    title: str
    description: str | None
    status: TaskStatus | None
    priority: TaskPriority | None
    estimated_hours: Decimal | None
    actual_hours: Decimal | None
    start_date: date | None
    due_date: date | None
