import uuid
from datetime import UTC, datetime
from pathlib import Path

from fastapi import UploadFile
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import settings
from app.models.task import Task, TaskStatus
from app.models.user import User
from app.services.task_exceptions import (
    InvalidFileError,
    TaskAccessDeniedError,
    TaskAlreadyDistributedError,
    TaskNotFoundError,
    TaskNotReadyError,
)
from app.services.template_exceptions import TemplateNotFoundError
from app.services.template_service import get_template_for_task

ALLOWED_CONTENT_TYPES = {
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    "application/octet-stream",
}


def _upload_root() -> Path:
    root = Path(settings.UPLOAD_DIR)
    root.mkdir(parents=True, exist_ok=True)
    return root


async def create_task_from_upload(
    db: AsyncSession,
    user: User,
    file: UploadFile,
    template_id: uuid.UUID | None = None,
) -> Task:
    if not file.filename or not file.filename.lower().endswith(".xlsx"):
        raise InvalidFileError("Only .xlsx files are allowed")

    if file.content_type and file.content_type not in ALLOWED_CONTENT_TYPES:
        raise InvalidFileError("Invalid file type")

    content = await file.read()
    max_bytes = settings.MAX_UPLOAD_SIZE_MB * 1024 * 1024
    if len(content) > max_bytes:
        raise InvalidFileError(f"File exceeds {settings.MAX_UPLOAD_SIZE_MB}MB limit")

    task_id = uuid.uuid4()
    task_dir = _upload_root() / str(user.id) / str(task_id)
    task_dir.mkdir(parents=True, exist_ok=True)
    file_path = task_dir / "original.xlsx"
    file_path.write_bytes(content)

    filter_template_id: uuid.UUID | None = None
    if template_id is not None:
        try:
            template = await get_template_for_task(db, template_id, user)
            filter_template_id = template.id
        except TemplateNotFoundError:
            raise InvalidFileError("Template not found") from None

    task = Task(
        id=task_id,
        user_id=user.id,
        original_filename=file.filename,
        file_path=str(file_path),
        status=TaskStatus.PENDING,
        filter_template_id=filter_template_id,
    )
    db.add(task)
    await db.commit()
    await db.refresh(task)
    return task


async def get_user_tasks(db: AsyncSession, user: User) -> list[Task]:
    result = await db.execute(
        select(Task).where(Task.user_id == user.id).order_by(Task.created_at.desc())
    )
    return list(result.scalars().all())


async def get_task_by_id(
    db: AsyncSession,
    user: User,
    task_id: uuid.UUID,
) -> Task:
    task = await db.get(Task, task_id)
    if task is None:
        raise TaskNotFoundError
    if task.user_id != user.id:
        raise TaskAccessDeniedError
    return task


async def mark_processing(db: AsyncSession, task: Task) -> Task:
    task.status = TaskStatus.PROCESSING
    await db.commit()
    await db.refresh(task)
    return task


async def mark_completed(db: AsyncSession, task: Task) -> Task:
    task.status = TaskStatus.COMPLETED
    task.completed_at = datetime.now(UTC)
    await db.commit()
    await db.refresh(task)
    return task


async def mark_failed(db: AsyncSession, task: Task, message: str) -> Task:
    task.status = TaskStatus.FAILED
    task.error_message = message
    task.completed_at = datetime.now(UTC)
    await db.commit()
    await db.refresh(task)
    return task


def ensure_task_ready_for_download(task: Task) -> Path:
    if task.status != TaskStatus.COMPLETED:
        raise TaskNotReadyError
    if not task.cleaned_file_path:
        raise TaskNotReadyError
    path = Path(task.cleaned_file_path)
    if not path.exists():
        raise TaskNotReadyError
    return path


def ensure_task_ready_for_distribute(task: Task) -> None:
    if task.status != TaskStatus.COMPLETED:
        raise TaskNotReadyError
    if task.assignees is not None:
        raise TaskAlreadyDistributedError
