"""crm format config, assignees, campaigns

Revision ID: 006
Revises: 005
Create Date: 2026-06-24

"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects import postgresql

revision: str = "006"
down_revision: str | None = "005"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None

pipeline_stage_enum = postgresql.ENUM(
    "format_review",
    "validating",
    "distributing",
    "ready",
    "drafting",
    "sending",
    "sent",
    "partial_failure",
    name="pipelinestage",
    create_type=False,
)

campaign_mode_enum = postgresql.ENUM(
    "per_assignee",
    "single_sender",
    name="campaignmode",
    create_type=False,
)

campaign_status_enum = postgresql.ENUM(
    "draft",
    "queued",
    "sending",
    "sent",
    "partial_failure",
    "failed",
    name="campaignstatus",
    create_type=False,
)


def upgrade() -> None:
    pipeline_stage_enum.create(op.get_bind(), checkfirst=True)
    campaign_mode_enum.create(op.get_bind(), checkfirst=True)
    campaign_status_enum.create(op.get_bind(), checkfirst=True)

    op.add_column(
        "tasks",
        sa.Column("format_config", postgresql.JSONB(astext_type=sa.Text()), nullable=True),
    )
    op.add_column(
        "tasks",
        sa.Column(
            "pipeline_stage",
            pipeline_stage_enum,
            nullable=False,
            server_default="format_review",
        ),
    )
    op.add_column(
        "tasks",
        sa.Column("assignee_details", postgresql.JSONB(astext_type=sa.Text()), nullable=True),
    )

    op.create_table(
        "assignee_profiles",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column(
            "user_id",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("users.id", ondelete="CASCADE"),
            nullable=False,
            index=True,
        ),
        sa.Column("name", sa.String(255), nullable=False),
        sa.Column("email", sa.String(320), nullable=False),
        sa.Column("gmail_refresh_token_enc", sa.Text(), nullable=True),
        sa.Column("gmail_connected", sa.Boolean(), nullable=False, server_default="false"),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.func.now(),
            nullable=False,
        ),
        sa.UniqueConstraint("user_id", "email", name="uq_assignee_profiles_user_email"),
    )

    op.create_table(
        "message_templates",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column(
            "user_id",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("users.id", ondelete="CASCADE"),
            nullable=False,
            index=True,
        ),
        sa.Column("name", sa.String(255), nullable=False),
        sa.Column("subject", sa.String(512), nullable=False),
        sa.Column("body_html", sa.Text(), nullable=False),
        sa.Column("body_text", sa.Text(), nullable=False),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.func.now(),
            nullable=False,
        ),
    )

    op.create_table(
        "email_campaigns",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column(
            "task_id",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("tasks.id", ondelete="CASCADE"),
            nullable=False,
            index=True,
        ),
        sa.Column(
            "user_id",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("users.id", ondelete="CASCADE"),
            nullable=False,
            index=True,
        ),
        sa.Column("mode", campaign_mode_enum, nullable=False),
        sa.Column("sender_assignee_id", postgresql.UUID(as_uuid=True), nullable=True),
        sa.Column(
            "template_id",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("message_templates.id", ondelete="SET NULL"),
            nullable=True,
        ),
        sa.Column("subject", sa.String(512), nullable=False),
        sa.Column("body_html", sa.Text(), nullable=False),
        sa.Column("body_text", sa.Text(), nullable=False),
        sa.Column("status", campaign_status_enum, nullable=False, server_default="draft"),
        sa.Column("stats", postgresql.JSONB(astext_type=sa.Text()), nullable=True),
        sa.Column("gmail_draft_ids", postgresql.JSONB(astext_type=sa.Text()), nullable=True),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.func.now(),
            nullable=False,
        ),
        sa.Column("completed_at", sa.DateTime(timezone=True), nullable=True),
    )

    op.create_table(
        "email_campaign_logs",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column(
            "campaign_id",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("email_campaigns.id", ondelete="CASCADE"),
            nullable=False,
            index=True,
        ),
        sa.Column("recipient_email", sa.String(320), nullable=False),
        sa.Column("assignee_name", sa.String(255), nullable=True),
        sa.Column("status", sa.String(32), nullable=False),
        sa.Column("error", sa.Text(), nullable=True),
        sa.Column("batch_index", sa.Integer(), nullable=False, server_default="0"),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.func.now(),
            nullable=False,
        ),
    )


def downgrade() -> None:
    op.drop_table("email_campaign_logs")
    op.drop_table("email_campaigns")
    op.drop_table("message_templates")
    op.drop_table("assignee_profiles")
    op.drop_column("tasks", "assignee_details")
    op.drop_column("tasks", "pipeline_stage")
    op.drop_column("tasks", "format_config")
    campaign_status_enum.drop(op.get_bind(), checkfirst=True)
    campaign_mode_enum.drop(op.get_bind(), checkfirst=True)
    pipeline_stage_enum.drop(op.get_bind(), checkfirst=True)
