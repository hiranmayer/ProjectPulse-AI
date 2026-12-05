from decimal import Decimal

from pydantic import BaseModel, ConfigDict


class EVMMetricsResponse(BaseModel):
    model_config = ConfigDict(extra="forbid")

    bac: Decimal | None
    pv: Decimal | None
    ev: Decimal | None
    ac: Decimal | None
    cv: Decimal | None
    sv: Decimal | None
    cpi: Decimal | None
    spi: Decimal | None
    eac: Decimal | None
    etc: Decimal | None
    vac: Decimal | None


class EVMResponse(BaseModel):
    model_config = ConfigDict(extra="forbid")

    project_id: int
    metrics: EVMMetricsResponse
    assumptions: list[str]
    limitations: list[str]
