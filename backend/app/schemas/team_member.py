from decimal import Decimal

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator


class TeamMemberFields(BaseModel):
    model_config = ConfigDict(extra="forbid")

    name: str = Field(min_length=1, max_length=120)
    role: str | None = Field(default=None, max_length=100)
    hourly_rate: Decimal = Field(
        default=Decimal("0"),
        ge=0,
        max_digits=10,
        decimal_places=2,
    )
    availability_hours: Decimal = Field(
        default=Decimal("40"),
        ge=0,
        max_digits=8,
        decimal_places=2,
    )
    skills: str | None = Field(default=None, max_length=500)

    @field_validator("name")
    @classmethod
    def validate_name(cls, value: str) -> str:
        value = value.strip()
        if not value:
            raise ValueError("Team member name cannot be blank")
        return value

    @field_validator("role", "skills")
    @classmethod
    def normalize_optional_text(cls, value: str | None) -> str | None:
        if value is None:
            return None
        value = value.strip()
        return value or None


class TeamMemberCreate(TeamMemberFields):
    pass


class TeamMemberUpdate(TeamMemberFields):
    project_id: int = Field(gt=0)
    role: str | None = Field(max_length=100)
    hourly_rate: Decimal = Field(ge=0, max_digits=10, decimal_places=2)
    availability_hours: Decimal = Field(ge=0, max_digits=8, decimal_places=2)
    skills: str | None = Field(max_length=500)


class TeamMemberPatch(BaseModel):
    model_config = ConfigDict(extra="forbid")

    project_id: int | None = None
    name: str | None = None
    role: str | None = Field(default=None, max_length=100)
    hourly_rate: Decimal | None = Field(
        default=None,
        ge=0,
        max_digits=10,
        decimal_places=2,
    )
    availability_hours: Decimal | None = Field(
        default=None,
        ge=0,
        max_digits=8,
        decimal_places=2,
    )
    skills: str | None = Field(default=None, max_length=500)

    @model_validator(mode="after")
    def validate_changes(self) -> "TeamMemberPatch":
        if not self.model_fields_set:
            raise ValueError("At least one team member field must be provided")
        for field in ("project_id", "name", "hourly_rate", "availability_hours"):
            if field in self.model_fields_set and getattr(self, field) is None:
                raise ValueError(f"{field.replace('_', ' ').capitalize()} cannot be null")
        return self


class TeamMemberResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True, extra="forbid")

    id: int
    project_id: int
    name: str
    role: str | None
    hourly_rate: Decimal | None
    availability_hours: Decimal | None
    skills: str | None
