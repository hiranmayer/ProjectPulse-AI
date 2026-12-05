from datetime import date, datetime
from decimal import Decimal
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator


ProjectStatus = Literal["planning", "active", "on_hold", "completed", "cancelled"]


class ProjectFields(BaseModel):
    model_config = ConfigDict(extra="forbid")

    name: str = Field(min_length=1, max_length=150)
    description: str | None = None
    status: ProjectStatus = "planning"
    planned_budget: Decimal = Field(ge=0, max_digits=12, decimal_places=2)
    actual_cost: Decimal = Field(default=Decimal("0"), ge=0, max_digits=12, decimal_places=2)
    start_date: date | None = None
    deadline: date | None = None

    @field_validator("name")
    @classmethod
    def validate_name(cls, value: str) -> str:
        value = value.strip()
        if not value:
            raise ValueError("Project name cannot be blank")
        return value

    @model_validator(mode="after")
    def validate_dates(self) -> "ProjectFields":
        if self.start_date and self.deadline and self.deadline < self.start_date:
            raise ValueError("Deadline cannot be before the start date")
        return self


class ProjectCreate(ProjectFields):
    pass


class ProjectUpdate(ProjectFields):
    description: str | None
    status: ProjectStatus
    actual_cost: Decimal = Field(ge=0, max_digits=12, decimal_places=2)
    start_date: date | None
    deadline: date | None


class ProjectPatch(BaseModel):
    model_config = ConfigDict(extra="forbid")

    name: str | None = None
    description: str | None = None
    status: ProjectStatus | None = None
    planned_budget: Decimal | None = None
    actual_cost: Decimal | None = None
    start_date: date | None = None
    deadline: date | None = None

    @model_validator(mode="after")
    def validate_has_changes(self) -> "ProjectPatch":
        if not self.model_fields_set:
            raise ValueError("At least one project field must be provided")
        return self


class ProjectResponse(ProjectFields):
    id: int
    owner_id: int
    created_at: datetime

    model_config = ConfigDict(from_attributes=True, extra="forbid")
