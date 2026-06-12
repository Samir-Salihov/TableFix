import enum
import uuid
from typing import TYPE_CHECKING

from sqlalchemy import Enum, ForeignKey, Integer, String
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import Base


class RemovalReason(str, enum.Enum):
    JUNK_PATTERN = "junk_pattern"
    NON_GMAIL = "non_gmail"
    DUPLICATE = "duplicate"
    INVALID_SYNTAX = "invalid_syntax"
    SMTP_FAILED = "smtp_failed"


class RemovedLead(Base):
    __tablename__ = "removed_leads"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
    )
    task_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("tasks.id", ondelete="CASCADE"),
        index=True,
        nullable=False,
    )
    original_row_index: Mapped[int] = mapped_column(Integer, nullable=False)
    full_name: Mapped[str] = mapped_column(String(512), nullable=False)
    email: Mapped[str] = mapped_column(String(255), nullable=False)
    reason: Mapped[RemovalReason] = mapped_column(
        Enum(
            RemovalReason,
            name="removalreason",
            values_callable=lambda enum: [member.value for member in enum],
        ),
        nullable=False,
    )

    task: Mapped["Task"] = relationship("Task", back_populates="removed_leads")


if TYPE_CHECKING:
    from app.models.task import Task
