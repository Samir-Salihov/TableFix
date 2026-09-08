"""user approval workflow

Revision ID: 005
Revises: 004
Create Date: 2026-06-24

"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects import postgresql

revision: str = "005"
down_revision: str | None = "004"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None

approval_status_enum = postgresql.ENUM(
    "pending",
    "approved",
    "rejected",
    name="approvalstatus",
    create_type=True,
)


def upgrade() -> None:
    approval_status_enum.create(op.get_bind(), checkfirst=True)

    op.add_column(
        "users",
        sa.Column(
            "approval_status",
            approval_status_enum,
            nullable=False,
            server_default="approved",
        ),
    )
    op.add_column(
        "users",
        sa.Column("registration_password_encrypted", sa.String(length=512), nullable=True),
    )
    op.add_column(
        "users",
        sa.Column(
            "onboarding_completed",
            sa.Boolean(),
            nullable=False,
            server_default=sa.false(),
        ),
    )
    op.add_column(
        "users",
        sa.Column("approved_at", sa.DateTime(timezone=True), nullable=True),
    )

    op.create_table(
        "blocked_emails",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column("email", sa.String(length=255), nullable=False),
        sa.Column("blocked_by", postgresql.UUID(as_uuid=True), nullable=True),
        sa.Column("reason", sa.String(length=512), nullable=True),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.func.now(),
            nullable=False,
        ),
        sa.ForeignKeyConstraint(["blocked_by"], ["users.id"], ondelete="SET NULL"),
        sa.UniqueConstraint("email"),
    )
    op.create_index("ix_blocked_emails_email", "blocked_emails", ["email"])


def downgrade() -> None:
    op.drop_index("ix_blocked_emails_email", table_name="blocked_emails")
    op.drop_table("blocked_emails")
    op.drop_column("users", "approved_at")
    op.drop_column("users", "onboarding_completed")
    op.drop_column("users", "registration_password_encrypted")
    op.drop_column("users", "approval_status")
    approval_status_enum.drop(op.get_bind(), checkfirst=True)
