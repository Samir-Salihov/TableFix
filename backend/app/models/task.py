import enum
import uuid
from datetime import datetime
from typing import TYPE_CHECKING

from sqlalchemy import DateTime, Enum, ForeignKey, Integer, String, Text, func
from sqlalchemy.dialects.postgresql import JSONB, UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import Base


class TaskStatus(str, enum.Enum):
    PENDING = "pending"
    PROCESSING = "processing"
    COMPLETED = "completed"
    FAILED = "failed"


class PipelineStage(str, enum.Enum):
    FORMAT_REVIEW = "format_review"
    VALIDATING = "validating"
    DISTRIBUTING = "distributing"
    READY = "ready"
    DRAFTING = "drafting"
    SENDING = "sending"
    SENT = "sent"
    PARTIAL_FAILURE = "partial_failure"


class Task(Base):
    __tablename__ = "tasks"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
    )
    user_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("users.id", ondelete="CASCADE"),
        index=True,
        nullable=False,
    )
    original_filename: Mapped[str] = mapped_column(String(512), nullable=False)
    file_path: Mapped[str] = mapped_column(String(1024), nullable=False)
    cleaned_file_path: Mapped[str | None] = mapped_column(String(1024), nullable=True)
    status: Mapped[TaskStatus] = mapped_column(
        Enum(
            TaskStatus,
            name="taskstatus",
            values_callable=lambda enum: [member.value for member in enum],
        ),
        default=TaskStatus.PENDING,
        nullable=False,
    )
    total_rows: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    valid_count: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    removed_count: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    assignees: Mapped[list | None] = mapped_column(JSONB, nullable=True)
    assignee_details: Mapped[list | None] = mapped_column(JSONB, nullable=True)
    format_config: Mapped[dict | None] = mapped_column(JSONB, nullable=True)
    pipeline_stage: Mapped[PipelineStage] = mapped_column(
        Enum(
            PipelineStage,
            name="pipelinestage",
            values_callable=lambda enum: [member.value for member in enum],
        ),
        default=PipelineStage.FORMAT_REVIEW,
        nullable=False,
    )
    filter_template_id: Mapped[uuid.UUID | None] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("filter_templates.id", ondelete="SET NULL"),
        index=True,
        nullable=True,
    )
    error_message: Mapped[str | None] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False,
    )
    completed_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True),
        nullable=True,
    )

    removed_leads: Mapped[list["RemovedLead"]] = relationship(
        "RemovedLead",
        back_populates="task",
        cascade="all, delete-orphan",
    )
    filter_template: Mapped["FilterTemplate | None"] = relationship(
        "FilterTemplate",
        back_populates="tasks",
    )


if TYPE_CHECKING:
    from app.models.filter_template import FilterTemplate
    from app.models.removed_lead import RemovedLead
