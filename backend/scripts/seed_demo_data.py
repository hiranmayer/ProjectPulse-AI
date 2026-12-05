from __future__ import annotations

import os
import sys
from dataclasses import dataclass
from datetime import date, timedelta
from decimal import Decimal
from getpass import getpass
from typing import Any, Mapping

from sqlalchemy.engine import URL, make_url
from sqlalchemy.orm import Session


DEMO_SEED_FLAG = "PROJECTPULSE_ALLOW_DEMO_SEED"
DEMO_USER_EMAIL = "projectpulse.showcase@projectpulse.demo"
DEMO_USER_NAME = "ProjectPulse AI Demo Account"
LOCAL_DATABASE_HOSTS = {"localhost", "127.0.0.1", "::1"}


class DemoSeedSafetyError(RuntimeError):
    pass


@dataclass(frozen=True)
class DemoTask:
    title: str
    description: str
    status: str
    priority: str
    estimated_hours: Decimal
    actual_hours: Decimal
    start_day: int
    due_day: int


@dataclass(frozen=True)
class DemoTeamMember:
    name: str
    role: str
    hourly_rate: Decimal
    availability_hours: Decimal
    skills: str


@dataclass(frozen=True)
class DemoExpense:
    category: str
    description: str
    amount: Decimal
    day: int


@dataclass(frozen=True)
class DemoRisk:
    title: str
    description: str
    probability: Decimal
    impact: str
    mitigation_plan: str
    status: str


@dataclass(frozen=True)
class DemoProject:
    name: str
    description: str
    status: str
    planned_budget: Decimal
    actual_cost: Decimal
    start_day: int
    deadline_day: int
    tasks: tuple[DemoTask, ...]
    team_members: tuple[DemoTeamMember, ...]
    expenses: tuple[DemoExpense, ...]
    risks: tuple[DemoRisk, ...]


def build_demo_plan(today: date) -> tuple[DemoProject, ...]:
    return (
        DemoProject(
            name="ProjectPulse AI",
            description="Explainable project risk and performance management platform.",
            status="active",
            planned_budget=Decimal("80000.00"),
            actual_cost=Decimal("31500.00"),
            start_day=-90,
            deadline_day=45,
            tasks=(
                DemoTask("Define data model and API contracts", "Finalize project entities and request/response contracts.", "completed", "high", Decimal("16.00"), Decimal("18.00"), 0, 20),
                DemoTask("Implement authentication and project ownership", "Secure project operations and ownership checks.", "completed", "urgent", Decimal("24.00"), Decimal("27.00"), 10, 35),
                DemoTask("Build analytics dashboard components", "Implement project-scoped delivery and budget analytics.", "in_progress", "high", Decimal("32.00"), Decimal("18.00"), 45, 80),
                DemoTask("Integrate EVM and risk summaries", "Connect supported EVM values and risk-register summaries.", "in_progress", "medium", Decimal("24.00"), Decimal("10.00"), 55, 95),
                DemoTask("Add responsive dashboard verification", "Verify layouts at mobile, tablet, and desktop widths.", "pending", "medium", Decimal("18.00"), Decimal("0.00"), 95, 120),
                DemoTask("Resolve external API edge cases", "Document and resolve remaining third-party API limitations.", "blocked", "high", Decimal("12.00"), Decimal("4.00"), 80, 105),
            ),
            team_members=(
                DemoTeamMember("Priya Nair", "Backend Engineer", Decimal("5200.00"), Decimal("35.00"), "FastAPI, SQLAlchemy, PostgreSQL, API design"),
                DemoTeamMember("Arjun Mehta", "Frontend Engineer", Decimal("4800.00"), Decimal("32.00"), "React, Vite, Tailwind CSS, Recharts"),
                DemoTeamMember("Riya Das", "Quality Engineer", Decimal("3600.00"), Decimal("24.00"), "Pytest, API testing, accessibility, regression testing"),
            ),
            expenses=(
                DemoExpense("Development", "API contracts and authentication implementation", Decimal("8500.00"), 5),
                DemoExpense("Infrastructure", "Development and staging hosting", Decimal("1250.00"), 20),
                DemoExpense("Software licenses", "Design and issue-tracking licenses", Decimal("2200.00"), 35),
                DemoExpense("Testing", "API regression test support", Decimal("1800.00"), 55),
                DemoExpense("Design", "Dashboard interaction and visual review", Decimal("3200.00"), 70),
                DemoExpense("Other", "Domain and demonstration preparation", Decimal("650.00"), 85),
            ),
            risks=(
                DemoRisk("External API rate limits", "A third-party analytics API may limit requests during a demonstration.", Decimal("0.35"), "Schedule delay", "Cache non-sensitive reference data and agree on a request budget before the demo.", "open"),
                DemoRisk("Unexpected cloud cost growth", "Development environments may remain active longer than planned.", Decimal("0.25"), "Budget increase", "Review usage weekly and shut down unused development resources.", "mitigated"),
            ),
        ),
        DemoProject(
            name="Healthcare Appointment Platform",
            description="A patient appointment and clinic scheduling platform demonstration.",
            status="active",
            planned_budget=Decimal("145000.00"),
            actual_cost=Decimal("97250.00"),
            start_day=-70,
            deadline_day=100,
            tasks=(
                DemoTask("Design appointment slot service", "Define availability rules and prevent double booking.", "completed", "high", Decimal("26.00"), Decimal("28.00"), 0, 25),
                DemoTask("Build patient profile workflows", "Implement patient contact and appointment preferences.", "completed", "medium", Decimal("20.00"), Decimal("19.00"), 10, 40),
                DemoTask("Integrate appointment reminders", "Connect reminder delivery with appointment lifecycle events.", "in_progress", "high", Decimal("24.00"), Decimal("15.00"), 55, 90),
                DemoTask("Create clinic staff scheduling view", "Show clinic capacity and staff availability.", "in_progress", "medium", Decimal("22.00"), Decimal("9.00"), 65, 105),
                DemoTask("Complete accessibility review", "Review keyboard access, labels, and screen-reader semantics.", "pending", "urgent", Decimal("16.00"), Decimal("0.00"), 110, 135),
                DemoTask("Run peak-hour load tests", "Exercise booking and availability endpoints under expected load.", "pending", "high", Decimal("20.00"), Decimal("0.00"), 120, 145),
            ),
            team_members=(
                DemoTeamMember("Maya Iyer", "Product Designer", Decimal("4300.00"), Decimal("28.00"), "Healthcare workflows, prototyping, usability research"),
                DemoTeamMember("Kabir Shah", "Full-stack Engineer", Decimal("5600.00"), Decimal("36.00"), "React, Python, REST APIs, scheduling systems"),
            ),
            expenses=(
                DemoExpense("Development", "Appointment workflow implementation", Decimal("12500.00"), 5),
                DemoExpense("Infrastructure", "Clinic staging environment", Decimal("3800.00"), 15),
                DemoExpense("Software licenses", "Healthcare design system licenses", Decimal("4600.00"), 25),
                DemoExpense("Testing", "Integration and accessibility testing", Decimal("5200.00"), 40),
                DemoExpense("Design", "Patient intake experience design", Decimal("3400.00"), 55),
                DemoExpense("Other", "Sandbox messaging credits", Decimal("1150.00"), 65),
            ),
            risks=(
                DemoRisk("Patient data access misconfiguration", "Incorrect access rules could expose sensitive appointment details.", Decimal("0.30"), "Privacy exposure", "Use least-privilege roles and add access-control tests for every patient-facing endpoint.", "open"),
                DemoRisk("Third-party SMS delivery delays", "Reminder messages may arrive after an appointment time during provider congestion.", Decimal("0.45"), "Communication delay", "Track delivery callbacks and provide a secondary in-app reminder channel.", "mitigated"),
                DemoRisk("Incomplete accessibility coverage", "Some booking steps may not work with keyboard-only navigation.", Decimal("0.20"), "Usability impact", "Include keyboard and screen-reader checks in the release checklist.", "open"),
            ),
        ),
        DemoProject(
            name="E-Commerce Management System",
            description="A catalog, checkout, inventory, and returns workflow demonstration.",
            status="on_hold",
            planned_budget=Decimal("110000.00"),
            actual_cost=Decimal("104500.00"),
            start_day=-110,
            deadline_day=20,
            tasks=(
                DemoTask("Import product catalog", "Load and validate product catalog records.", "completed", "medium", Decimal("18.00"), Decimal("20.00"), 0, 20),
                DemoTask("Reconcile checkout totals", "Verify tax, discounts, and order totals across checkout steps.", "completed", "high", Decimal("30.00"), Decimal("34.00"), 20, 45),
                DemoTask("Synchronize stock reservations", "Keep inventory reservations consistent during concurrent checkouts.", "in_progress", "urgent", Decimal("28.00"), Decimal("21.00"), 55, 80),
                DemoTask("Harden payment retry handling", "Prevent duplicate charges when payment callbacks are delayed.", "blocked", "high", Decimal("16.00"), Decimal("5.00"), 65, 90),
                DemoTask("Implement returns workflow", "Support return requests and status tracking.", "pending", "medium", Decimal("22.00"), Decimal("0.00"), 90, 110),
                DemoTask("Review production readiness", "Complete operational, monitoring, and rollback checks.", "pending", "low", Decimal("12.00"), Decimal("0.00"), 95, 115),
            ),
            team_members=(
                DemoTeamMember("Dev Patel", "Commerce Engineer", Decimal("5900.00"), Decimal("34.00"), "Payments, inventory, Python, transaction design"),
                DemoTeamMember("Anika Roy", "Test Engineer", Decimal("3900.00"), Decimal("30.00"), "Checkout testing, browser automation, data reconciliation"),
            ),
            expenses=(
                DemoExpense("Development", "Checkout and inventory development", Decimal("16400.00"), 10),
                DemoExpense("Infrastructure", "Catalog import and staging resources", Decimal("6200.00"), 25),
                DemoExpense("Software licenses", "Payment sandbox and catalog tooling", Decimal("5100.00"), 45),
                DemoExpense("Testing", "Payment flow and reconciliation testing", Decimal("8400.00"), 60),
                DemoExpense("Design", "Product listing and checkout design", Decimal("4900.00"), 80),
                DemoExpense("Other", "Demonstration catalog preparation", Decimal("1350.00"), 100),
            ),
            risks=(
                DemoRisk("Payment provider outage", "A provider outage could interrupt order placement.", Decimal("0.55"), "Revenue disruption", "Monitor provider health and document a tested retry and customer-support procedure.", "open"),
                DemoRisk("Inventory synchronization race conditions", "Concurrent order updates may briefly display stale stock.", Decimal("0.40"), "Stock accuracy", "Use idempotent inventory updates and reconcile reservations at regular intervals.", "mitigated"),
            ),
        ),
        DemoProject(
            name="Campus Event Management System",
            description="A campus event registration, volunteer, and communications platform.",
            status="active",
            planned_budget=Decimal("42000.00"),
            actual_cost=Decimal("8250.00"),
            start_day=-30,
            deadline_day=75,
            tasks=(
                DemoTask("Agree event proposal and scope", "Confirm event requirements, roles, and registration milestones.", "completed", "low", Decimal("12.00"), Decimal("10.00"), 0, 12),
                DemoTask("Build attendee registration flow", "Collect registrations and provide confirmation details.", "in_progress", "high", Decimal("26.00"), Decimal("13.00"), 20, 50),
                DemoTask("Create volunteer shift planner", "Coordinate volunteer availability and event shifts.", "in_progress", "medium", Decimal("18.00"), Decimal("7.00"), 25, 55),
                DemoTask("Review venue capacity", "Validate registration limits against approved venue capacity.", "pending", "high", Decimal("16.00"), Decimal("0.00"), 55, 75),
                DemoTask("Schedule attendee notifications", "Prepare event reminders and schedule change notices.", "pending", "medium", Decimal("14.00"), Decimal("0.00"), 60, 85),
                DemoTask("Prepare post-event report", "Define attendance and feedback summaries for organizers.", "pending", "low", Decimal("10.00"), Decimal("0.00"), 70, 95),
            ),
            team_members=(
                DemoTeamMember("Neha Kulkarni", "Project Coordinator", Decimal("3200.00"), Decimal("26.00"), "Event operations, stakeholder coordination, reporting"),
                DemoTeamMember("Samar Bose", "Frontend Developer", Decimal("4100.00"), Decimal("30.00"), "React, responsive forms, accessibility, UI integration"),
            ),
            expenses=(
                DemoExpense("Development", "Event registration workflow implementation", Decimal("3400.00"), 2),
                DemoExpense("Infrastructure", "Event platform staging", Decimal("650.00"), 6),
                DemoExpense("Software licenses", "Collaboration and ticketing licenses", Decimal("1200.00"), 12),
                DemoExpense("Testing", "Registration flow verification", Decimal("900.00"), 17),
                DemoExpense("Design", "Campus event visual system", Decimal("1800.00"), 22),
                DemoExpense("Other", "Demonstration event content and printing", Decimal("450.00"), 27),
            ),
            risks=(
                DemoRisk("Low event registration conversion", "Registration may fall below the organizer's attendance target.", Decimal("0.28"), "Attendance shortfall", "Share registration updates with campus groups and monitor sign-up progress weekly.", "open"),
                DemoRisk("Venue capacity changes", "A last-minute venue change could reduce the available attendee capacity.", Decimal("0.15"), "Schedule disruption", "Confirm venue capacity with facilities and identify an alternate room.", "closed"),
            ),
        ),
    )


def require_explicit_seed_flag(environment: Mapping[str, str]) -> None:
    if environment.get(DEMO_SEED_FLAG) != "1":
        raise DemoSeedSafetyError(
            f"Refusing to seed demo data. Set {DEMO_SEED_FLAG}=1 for this command only."
        )


def is_local_database_url(database_url: str | URL) -> bool:
    url = make_url(database_url) if isinstance(database_url, str) else database_url
    backend = url.get_backend_name()
    if backend == "sqlite":
        return True
    return backend == "postgresql" and (url.host or "").lower() in LOCAL_DATABASE_HOSTS


def _prompt_demo_password() -> str:
    password = getpass("Set a local-only password for the demo account: ")
    confirmation = getpass("Confirm the demo account password: ")
    if password != confirmation:
        raise DemoSeedSafetyError("Passwords did not match; no demo data was written.")
    if not 8 <= len(password) <= 128:
        raise DemoSeedSafetyError(
            "The password must be between 8 and 128 characters; no demo data was written."
        )
    return password


def _get_or_create(
    db: Session,
    model: Any,
    key_fields: dict[str, Any],
    values: dict[str, Any],
    counts: dict[str, dict[str, int]],
    record_type: str,
) -> Any:
    existing = db.query(model).filter_by(**key_fields).one_or_none()
    if existing is not None:
        counts[record_type]["existing"] += 1
        return existing

    record = model(**values)
    db.add(record)
    db.flush()
    counts[record_type]["created"] += 1
    return record


def _get_or_create_demo_user(db: Session, User: Any, hash_password: Any, counts: dict) -> Any:
    user = db.query(User).filter_by(email=DEMO_USER_EMAIL).one_or_none()
    if user is not None:
        if user.name != DEMO_USER_NAME:
            raise DemoSeedSafetyError(
                f"The reserved demo email {DEMO_USER_EMAIL} belongs to a different account; "
                "no account or project records were changed."
            )
        if not user.is_active:
            raise DemoSeedSafetyError(
                "The existing demo account is inactive; it was not modified."
            )
        counts["users"]["existing"] += 1
        return user

    password = _prompt_demo_password()
    user = User(
        name=DEMO_USER_NAME,
        email=DEMO_USER_EMAIL,
        hashed_password=hash_password(password),
        is_active=True,
    )
    db.add(user)
    db.flush()
    counts["users"]["created"] += 1
    return user


def _record_counts() -> dict[str, dict[str, int]]:
    return {
        record_type: {"created": 0, "existing": 0}
        for record_type in ("users", "projects", "tasks", "team members", "expenses", "risks")
    }


def _seed_records(
    db: Session,
    models: Mapping[str, Any],
    today: date,
    hash_password: Any,
) -> dict[str, dict[str, int]]:
    counts = _record_counts()
    user = _get_or_create_demo_user(db, models["User"], hash_password, counts)

    for project_spec in build_demo_plan(today):
        project_start = today + timedelta(days=project_spec.start_day)
        project_values = {
            "owner_id": user.id,
            "name": project_spec.name,
            "description": project_spec.description,
            "status": project_spec.status,
            "planned_budget": project_spec.planned_budget,
            "actual_cost": project_spec.actual_cost,
            "start_date": project_start,
            "deadline": today + timedelta(days=project_spec.deadline_day),
        }
        project = _get_or_create(
            db,
            models["Project"],
            {"owner_id": user.id, "name": project_spec.name},
            project_values,
            counts,
            "projects",
        )
        if project.start_date is None:
            raise DemoSeedSafetyError(
                f"Demo project {project.name!r} has no start date; "
                "the seeded schedule cannot be anchored safely."
            )

        for task_spec in project_spec.tasks:
            task_values = {
                "project_id": project.id,
                "title": task_spec.title,
                "description": task_spec.description,
                "status": task_spec.status,
                "priority": task_spec.priority,
                "estimated_hours": task_spec.estimated_hours,
                "actual_hours": task_spec.actual_hours,
                "start_date": project.start_date + timedelta(days=task_spec.start_day),
                "due_date": project.start_date + timedelta(days=task_spec.due_day),
            }
            _get_or_create(
                db,
                models["Task"],
                {"project_id": project.id, "title": task_spec.title},
                task_values,
                counts,
                "tasks",
            )

        for member_spec in project_spec.team_members:
            member_values = {
                "project_id": project.id,
                "name": member_spec.name,
                "role": member_spec.role,
                "hourly_rate": member_spec.hourly_rate,
                "availability_hours": member_spec.availability_hours,
                "skills": member_spec.skills,
            }
            _get_or_create(
                db,
                models["TeamMember"],
                {"project_id": project.id, "name": member_spec.name},
                member_values,
                counts,
                "team members",
            )

        for expense_spec in project_spec.expenses:
            expense_values = {
                "project_id": project.id,
                "category": expense_spec.category,
                "description": expense_spec.description,
                "amount": expense_spec.amount,
                "expense_date": project.start_date + timedelta(days=expense_spec.day),
            }
            _get_or_create(
                db,
                models["Expense"],
                {"project_id": project.id, "description": expense_spec.description},
                expense_values,
                counts,
                "expenses",
            )

        for risk_spec in project_spec.risks:
            risk_values = {
                "project_id": project.id,
                "title": risk_spec.title,
                "description": risk_spec.description,
                "probability": risk_spec.probability,
                "impact": risk_spec.impact,
                "mitigation_plan": risk_spec.mitigation_plan,
                "status": risk_spec.status,
            }
            _get_or_create(
                db,
                models["Risk"],
                {"project_id": project.id, "title": risk_spec.title},
                risk_values,
                counts,
                "risks",
            )

    return counts


def _validate_database_schema(engine: Any) -> None:
    from sqlalchemy import inspect

    required_columns = {
        "users": {"id", "name", "email", "hashed_password", "is_active"},
        "projects": {
            "id", "owner_id", "name", "description", "status",
            "planned_budget", "actual_cost", "start_date", "deadline",
        },
        "tasks": {
            "id", "project_id", "title", "description", "status", "priority",
            "estimated_hours", "actual_hours", "start_date", "due_date",
        },
        "team_members": {
            "id", "project_id", "name", "role", "hourly_rate",
            "availability_hours", "skills",
        },
        "expenses": {
            "id", "project_id", "category", "description", "amount", "expense_date",
        },
        "risks": {
            "id", "project_id", "title", "description", "probability",
            "impact", "mitigation_plan", "status",
        },
    }
    inspector = inspect(engine)
    missing: list[str] = []
    for table_name, expected_columns in required_columns.items():
        if not inspector.has_table(table_name):
            missing.append(f"{table_name} (table)")
            continue
        actual_columns = {column["name"] for column in inspector.get_columns(table_name)}
        missing.extend(
            f"{table_name}.{column_name}"
            for column_name in sorted(expected_columns - actual_columns)
        )
    if missing:
        raise DemoSeedSafetyError(
            "Database schema is not ready for demo seeding; missing "
            + ", ".join(missing)
            + ". No rows were written. Apply only the project's approved migrations first."
        )


def _print_summary(counts: Mapping[str, Mapping[str, int]]) -> None:
    print("Demo data seed complete. Existing matching records were left unchanged.")
    print(f"Demo login email: {DEMO_USER_EMAIL}")
    print("The account password is set interactively on first creation and is never printed.")
    for record_type, totals in counts.items():
        print(
            f"{record_type.title()}: "
            f"{totals['created']} created, {totals['existing']} already present"
        )


def main() -> None:
    from dotenv import load_dotenv

    load_dotenv()
    require_explicit_seed_flag(os.environ)

    if any(
        os.getenv(name, "").strip().lower() in {"prod", "production"}
        for name in ("APP_ENV", "ENVIRONMENT", "ENV")
    ):
        raise DemoSeedSafetyError("Demo seeding is disabled in production environments.")

    from app.database.connection import SessionLocal, engine

    if not is_local_database_url(engine.url):
        raise DemoSeedSafetyError(
            "Demo seeding only supports local SQLite or PostgreSQL on localhost; "
            "the configured database was not contacted."
        )
    _validate_database_schema(engine)

    from app.core.security import hash_password
    from app.models import Expense, Project, Risk, Task, TeamMember, User

    models = {
        "User": User,
        "Project": Project,
        "Task": Task,
        "TeamMember": TeamMember,
        "Expense": Expense,
        "Risk": Risk,
    }
    db = SessionLocal()
    try:
        try:
            with db.begin():
                counts = _seed_records(db, models, date.today(), hash_password)
        except Exception:
            db.rollback()
            raise
    finally:
        db.close()

    _print_summary(counts)


if __name__ == "__main__":
    try:
        main()
    except DemoSeedSafetyError as exc:
        print(f"Demo seed refused: {exc}", file=sys.stderr)
        raise SystemExit(2) from exc
