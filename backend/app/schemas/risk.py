from decimal import Decimal

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator


class RiskFields(BaseModel):
    model_config = ConfigDict(extra="forbid")

    title: str = Field(min_length=1, max_length=150)
    description: str | None = Field(default=None, max_length=5000)
    probability: Decimal = Field(
        default=Decimal("0"),
        ge=0,
        max_digits=5,
        decimal_places=2,
    )
    impact: str = Field(default="medium", min_length=1, max_length=30)
    mitigation_plan: str | None = Field(default=None, max_length=5000)
    status: str = Field(default="open", min_length=1, max_length=30)

    @field_validator("title", "impact", "status")
    @classmethod
    def validate_required_text(cls, value: str, info) -> str:
        value = value.strip()
        if not value:
            raise ValueError(f"{info.field_name.replace('_', ' ').capitalize()} cannot be blank")
        return value

    @field_validator("description", "mitigation_plan")
    @classmethod
    def normalize_optional_text(cls, value: str | None) -> str | None:
        if value is None:
            return None
        value = value.strip()
        return value or None


class RiskCreate(RiskFields):
    pass


class RiskUpdate(RiskFields):
    project_id: int = Field(gt=0)
    description: str | None = Field(max_length=5000)
    probability: Decimal = Field(ge=0, max_digits=5, decimal_places=2)
    impact: str = Field(min_length=1, max_length=30)
    mitigation_plan: str | None = Field(max_length=5000)
    status: str = Field(min_length=1, max_length=30)


class RiskPatch(BaseModel):
    model_config = ConfigDict(extra="forbid")

    project_id: int | None = None
    title: str | None = Field(default=None, min_length=1, max_length=150)
    description: str | None = Field(default=None, max_length=5000)
    probability: Decimal | None = Field(
        default=None,
        ge=0,
        max_digits=5,
        decimal_places=2,
    )
    impact: str | None = Field(default=None, min_length=1, max_length=30)
    mitigation_plan: str | None = Field(default=None, max_length=5000)
    status: str | None = Field(default=None, min_length=1, max_length=30)

    @model_validator(mode="after")
    def validate_changes(self) -> "RiskPatch":
        if not self.model_fields_set:
            raise ValueError("At least one risk field must be provided")
        for field in ("project_id", "title", "probability", "impact", "status"):
            if field in self.model_fields_set and getattr(self, field) is None:
                raise ValueError(f"{field.replace('_', ' ').capitalize()} cannot be null")
        return self


class RiskResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True, extra="forbid")

    id: int
    project_id: int
    title: str
    description: str | None
    probability: Decimal | None
    impact: str | None
    mitigation_plan: str | None
    status: str | None
