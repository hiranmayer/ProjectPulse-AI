"""Add nullable project ownership.

Existing projects remain unassigned until their owners are explicitly mapped.
Downgrading drops owner_id and permanently removes any ownership assignments
stored in it. Preserve those assignments before downgrading if they are needed.
"""
from alembic import op
import sqlalchemy as sa

revision = "a4b67c1d9e20"
down_revision = "31f6c2b9e8d0"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column("projects", sa.Column("owner_id", sa.Integer(), nullable=True))
    op.create_foreign_key(
        "fk_projects_owner_id_users",
        "projects",
        "users",
        ["owner_id"],
        ["id"],
    )
    op.create_index("ix_projects_owner_id", "projects", ["owner_id"], unique=False)


def downgrade() -> None:
    op.drop_index("ix_projects_owner_id", table_name="projects")
    op.drop_constraint("fk_projects_owner_id_users", "projects", type_="foreignkey")
    op.drop_column("projects", "owner_id")
