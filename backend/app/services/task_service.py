import json
import uuid
from datetime import UTC, datetime
from pathlib import Path

from fastapi import UploadFile
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.task import PipelineStage, Task, TaskStatus
from app.models.user import User
from app.schemas.format import FormatConfig
from app.services.format_detector import detect_format
from app.services.task_exceptions import (
    InvalidFileError,
    TaskAccessDeniedError,
    TaskAlreadyDistributedError,
    TaskNotFoundError,
    TaskNotReadyError,
)
from app.services.template_exceptions import TemplateNotFoundError
from app.services.template_service import get_template_for_task

ALLOWED_EXTENSIONS = {".xlsx", ".xls", ".html", ".htm"}
ALLOWED_CONTENT_TYPES = {
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    "application/vnd.ms-excel",
    "text/html",
    "application/octet-stream",
}


def _upload_root() -> Path:
    from app.core.config import settings

    root = Path(settings.UPLOAD_DIR)
    root.mkdir(parents=True, exist_ok=True)
    return root


def _original_filename(file: UploadFile) -> str:
    if not file.filename:
        raise InvalidFileError("Filename is required")
    return file.filename


def _validate_extension(filename: str) -> str:
    lower = filename.lower()
    if not any(lower.endswith(ext) for ext in ALLOWED_EXTENSIONS):
        raise InvalidFileError("Allowed formats: .xlsx, .xls, .html")
    return lower


async def preview_upload_file(file: UploadFile):
    from app.core.config import settings

    filename = _validate_extension(_original_filename(file))
    content = await file.read()
    max_bytes = settings.MAX_UPLOAD_SIZE_MB * 1024 * 1024
    if len(content) > max_bytes:
        raise InvalidFileError(f"File exceeds {settings.MAX_UPLOAD_SIZE_MB}MB limit")

    preview_dir = _upload_root() / "previews"
    preview_dir.mkdir(parents=True, exist_ok=True)
    preview_id = uuid.uuid4()
    suffix = Path(filename).suffix or ".xlsx"
    preview_path = preview_dir / f"{preview_id}{suffix}"
    preview_path.write_bytes(content)

    detection = detect_format(preview_path)
    return preview_path, detection


async def create_task_from_upload(
    db: AsyncSession,
    user: User,
    file: UploadFile,
    template_id: uuid.UUID | None = None,
    format_config: FormatConfig | None = None,
) -> Task:
    from app.core.config import settings

    filename = _validate_extension(_original_filename(file))

    if file.content_type and file.content_type not in ALLOWED_CONTENT_TYPES:
        raise InvalidFileError("Invalid file type")

    content = await file.read()
    max_bytes = settings.MAX_UPLOAD_SIZE_MB * 1024 * 1024
    if len(content) > max_bytes:
        raise InvalidFileError(f"File exceeds {settings.MAX_UPLOAD_SIZE_MB}MB limit")

    task_id = uuid.uuid4()
    task_dir = _upload_root() / str(user.id) / str(task_id)
    task_dir.mkdir(parents=True, exist_ok=True)

    suffix = Path(filename).suffix or ".xlsx"
    file_path = task_dir / f"original{suffix}"
    file_path.write_bytes(content)

    resolved_config = format_config
    if resolved_config is None:
        detection = detect_format(file_path)
        resolved_config = FormatConfig(
            column_mapping=detection.suggested_mapping,
            extra_columns=[],
            fix_gmail_typos=False,
            name_column_label=detection.suggested_mapping.name_column
            if detection.suggested_mapping.name_column in {"ФИО", "Название"}
            else "ФИО",
            is_standard_format=detection.is_standard_format,
        )

    filter_template_id: uuid.UUID | None = None
    if template_id is not None:
        try:
            template = await get_template_for_task(db, template_id, user)
            filter_template_id = template.id
        except TemplateNotFoundError:
            raise InvalidFileError("Template not found") from None

    initial_stage = (
        PipelineStage.VALIDATING
        if format_config is not None or resolved_config.is_standard_format
        else PipelineStage.FORMAT_REVIEW
    )

    task = Task(
        id=task_id,
        user_id=user.id,
        original_filename=filename,
        file_path=str(file_path),
        status=TaskStatus.PENDING,
        filter_template_id=filter_template_id,
        format_config=json.loads(resolved_config.model_dump_json()),
        pipeline_stage=initial_stage,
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
    task.pipeline_stage = PipelineStage.VALIDATING
    await db.commit()
    await db.refresh(task)
    return task


async def mark_completed(db: AsyncSession, task: Task) -> Task:
    task.status = TaskStatus.COMPLETED
    task.completed_at = datetime.now(UTC)
    task.pipeline_stage = PipelineStage.READY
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
