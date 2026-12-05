from datetime import date
from decimal import Decimal

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator


class ExpenseFields(BaseModel):
    model_config = ConfigDict(extra="forbid")

    category: str = Field(min_length=1, max_length=100)
    description: str | None = Field(default=None, max_length=2000)
    amount: Decimal = Field(ge=0, max_digits=12, decimal_places=2)
    expense_date: date

    @field_validator("category")
    @classmethod
    def validate_category(cls, value: str) -> str:
        value = value.strip()
        if not value:
            raise ValueError("Expense category cannot be blank")
        return value

    @field_validator("description")
    @classmethod
    def normalize_description(cls, value: str | None) -> str | None:
        if value is None:
            return None
        value = value.strip()
        return value or None


class ExpenseCreate(ExpenseFields):
    pass


class ExpenseUpdate(ExpenseFields):
    project_id: int = Field(gt=0)
    description: str | None = Field(max_length=2000)


class ExpensePatch(BaseModel):
    model_config = ConfigDict(extra="forbid")

    project_id: int | None = None
    category: str | None = Field(default=None, min_length=1, max_length=100)
    description: str | None = Field(default=None, max_length=2000)
    amount: Decimal | None = Field(
        default=None,
        ge=0,
        max_digits=12,
        decimal_places=2,
    )
    expense_date: date | None = None

    @model_validator(mode="after")
    def validate_changes(self) -> "ExpensePatch":
        if not self.model_fields_set:
            raise ValueError("At least one expense field must be provided")
        for field in ("project_id", "category", "amount", "expense_date"):
            if field in self.model_fields_set and getattr(self, field) is None:
                raise ValueError(f"{field.replace('_', ' ').capitalize()} cannot be null")
        return self


class ExpenseResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True, extra="forbid")

    id: int
    project_id: int
    category: str
    description: str | None
    amount: Decimal
    expense_date: date
