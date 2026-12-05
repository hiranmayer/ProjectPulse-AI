from dataclasses import dataclass
from decimal import Decimal, ROUND_HALF_UP


MONEY_QUANTUM = Decimal("0.01")
RATIO_QUANTUM = Decimal("0.0001")
EVM_ASSUMPTIONS = (
    "BAC uses projects.planned_budget.",
    "AC uses projects.actual_cost only. Expense amounts are not added because they may overlap with actual_cost.",
    "Monetary values use the project's stored monetary unit; the schema does not define a currency code.",
)
EVM_LIMITATIONS = (
    "PV is unavailable because the schema has no time-phased cost baseline.",
    "EV is unavailable because tasks have no baseline budget allocation or earned-value weighting that maps completion to project currency.",
    "CV, SV, CPI, SPI, EAC, ETC, and VAC are unavailable until supported PV and EV inputs exist.",
)


@dataclass(frozen=True)
class EVMMetrics:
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


def _money(value: Decimal | None) -> Decimal | None:
    if value is None:
        return None
    return value.quantize(MONEY_QUANTUM, rounding=ROUND_HALF_UP)


def _ratio(value: Decimal | None) -> Decimal | None:
    if value is None:
        return None
    return value.quantize(RATIO_QUANTUM, rounding=ROUND_HALF_UP)


def calculate_evm_metrics(
    *,
    bac: Decimal | None,
    pv: Decimal | None,
    ev: Decimal | None,
    ac: Decimal | None,
) -> EVMMetrics:
    bac = _money(bac)
    pv = _money(pv)
    ev = _money(ev)
    ac = _money(ac)

    cv = _money(ev - ac) if ev is not None and ac is not None else None
    sv = _money(ev - pv) if ev is not None and pv is not None else None

    cpi_exact = ev / ac if ev is not None and ac not in (None, Decimal("0")) else None
    spi_exact = ev / pv if ev is not None and pv not in (None, Decimal("0")) else None
    cpi = _ratio(cpi_exact)
    spi = _ratio(spi_exact)

    eac = (
        _money(bac / cpi_exact)
        if bac is not None and cpi_exact not in (None, Decimal("0"))
        else None
    )
    etc = _money(eac - ac) if eac is not None and ac is not None else None
    vac = _money(bac - eac) if bac is not None and eac is not None else None

    return EVMMetrics(
        bac=bac,
        pv=pv,
        ev=ev,
        ac=ac,
        cv=cv,
        sv=sv,
        cpi=cpi,
        spi=spi,
        eac=eac,
        etc=etc,
        vac=vac,
    )
