"""create users table

Revision ID: 001
Revises:
Create Date: 2026-06-10

"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects import postgresql

revision: str = "001"
down_revision: str | None = None
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None

auth_provider_enum = postgresql.ENUM(
    "credentials",
    "google",
    name="authprovider",
    create_type=False,
)
user_role_enum = postgresql.ENUM(
    "user",
    "admin",
    name="userrole",
    create_type=False,
)


def upgrade() -> None:
    auth_provider_enum.create(op.get_bind(), checkfirst=True)
    user_role_enum.create(op.get_bind(), checkfirst=True)

    op.create_table(
        "users",
        sa.Column("id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("email", sa.String(length=255), nullable=False),
        sa.Column("name", sa.String(length=255), nullable=False),
        sa.Column("avatar_url", sa.String(length=512), nullable=True),
        sa.Column("password_hash", sa.String(length=255), nullable=True),
        sa.Column(
            "provider",
            auth_provider_enum,
            nullable=False,
            server_default="credentials",
        ),
        sa.Column(
            "role",
            user_role_enum,
            nullable=False,
            server_default="user",
        ),
        sa.Column("accent_color", sa.String(length=32), nullable=True, server_default="stone"),
        sa.Column("locale", sa.String(length=5), nullable=False, server_default="ru"),
        sa.Column("is_blocked", sa.Boolean(), nullable=False, server_default=sa.false()),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index(op.f("ix_users_email"), "users", ["email"], unique=True)


def downgrade() -> None:
    op.drop_index(op.f("ix_users_email"), table_name="users")
    op.drop_table("users")
    user_role_enum.drop(op.get_bind(), checkfirst=True)
    auth_provider_enum.drop(op.get_bind(), checkfirst=True)
