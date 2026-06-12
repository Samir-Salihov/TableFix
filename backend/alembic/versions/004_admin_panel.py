"""admin panel tables

Revision ID: 004
Revises: 003
Create Date: 2026-06-10

"""

import json
from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects import postgresql

revision: str = "004"
down_revision: str | None = "003"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None

log_type_enum = postgresql.ENUM(
    "auth",
    "processing",
    name="logtype",
    create_type=False,
)
log_level_enum = postgresql.ENUM(
    "info",
    "warning",
    "error",
    name="loglevel",
    create_type=False,
)

DEFAULT_JUNK_WORDS = [
    "test",
    "new",
    "example",
    "sample",
    "demo",
    "temp",
    "fake",
    "none",
    "null",
    "admin",
    "info",
    "noreply",
    "no-reply",
]
DEFAULT_SETTINGS_ID = "00000000-0000-0000-0000-000000000001"


def upgrade() -> None:
    op.add_column(
        "users",
        sa.Column("last_login_at", sa.DateTime(timezone=True), nullable=True),
    )

    log_type_enum.create(op.get_bind(), checkfirst=True)
    log_level_enum.create(op.get_bind(), checkfirst=True)

    op.create_table(
        "system_logs",
        sa.Column("id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column(
            "log_type",
            postgresql.ENUM(
                "auth",
                "processing",
                name="logtype",
                create_type=False,
            ),
            nullable=False,
        ),
        sa.Column(
            "level",
            postgresql.ENUM(
                "info",
                "warning",
                "error",
                name="loglevel",
                create_type=False,
            ),
            nullable=False,
        ),
        sa.Column("message", sa.Text(), nullable=False),
        sa.Column("user_id", postgresql.UUID(as_uuid=True), nullable=True),
        sa.Column("metadata", postgresql.JSONB(astext_type=sa.Text()), nullable=True),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.ForeignKeyConstraint(["user_id"], ["users.id"], ondelete="SET NULL"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index(op.f("ix_system_logs_log_type"), "system_logs", ["log_type"], unique=False)
    op.create_index(op.f("ix_system_logs_user_id"), "system_logs", ["user_id"], unique=False)
    op.create_index(op.f("ix_system_logs_created_at"), "system_logs", ["created_at"], unique=False)

    op.create_table(
        "admin_settings",
        sa.Column("id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("smtp_enabled", sa.Boolean(), nullable=False, server_default=sa.text("true")),
        sa.Column("junk_words", postgresql.JSONB(astext_type=sa.Text()), nullable=False),
        sa.Column(
            "updated_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.Column("updated_by", postgresql.UUID(as_uuid=True), nullable=True),
        sa.ForeignKeyConstraint(["updated_by"], ["users.id"], ondelete="SET NULL"),
        sa.PrimaryKeyConstraint("id"),
    )

    junk_words_json = json.dumps(DEFAULT_JUNK_WORDS)
    op.execute(
        sa.text(
            "INSERT INTO admin_settings (id, smtp_enabled, junk_words) "
            "VALUES (CAST(:id AS uuid), true, CAST(:junk_words AS jsonb))"
        ).bindparams(id=DEFAULT_SETTINGS_ID, junk_words=junk_words_json)
    )


def downgrade() -> None:
    op.drop_table("admin_settings")
    op.drop_index(op.f("ix_system_logs_created_at"), table_name="system_logs")
    op.drop_index(op.f("ix_system_logs_user_id"), table_name="system_logs")
    op.drop_index(op.f("ix_system_logs_log_type"), table_name="system_logs")
    op.drop_table("system_logs")
    log_level_enum.drop(op.get_bind(), checkfirst=True)
    log_type_enum.drop(op.get_bind(), checkfirst=True)
    op.drop_column("users", "last_login_at")
