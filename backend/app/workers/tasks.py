import uuid
from datetime import UTC, datetime

from app.core.sync_database import SessionLocal
from app.models.system_log import LogLevel, LogType
from app.models.task import PipelineStage, Task, TaskStatus
from app.services.system_log_service import log_event_sync
from app.services.table_processor import TableFormatError, process_table
from app.services.webhook_service import dispatch_webhooks
from app.workers.celery_app import celery_app


def _notify_webhooks(db, task: Task, event: str) -> None:
    dispatch_webhooks(db, task.user_id, event, task)


def _log_task_failure(db, task: Task, error_message: str) -> None:
    log_event_sync(
        db,
        LogType.PROCESSING,
        LogLevel.ERROR,
        f"Task processing failed: {task.original_filename}",
        user_id=task.user_id,
        metadata={
            "task_id": str(task.id),
            "error_message": error_message,
        },
    )


@celery_app.task(name="process_table")
def process_table_task(task_id: str) -> None:
    db = SessionLocal()
    try:
        task_uuid = uuid.UUID(task_id)
        task = db.get(Task, task_uuid)
        if task is None:
            return

        task.status = TaskStatus.PROCESSING
        task.pipeline_stage = PipelineStage.VALIDATING
        db.commit()

        process_table(db, task_uuid)

        task = db.get(Task, task_uuid)
        if task is not None and task.status == TaskStatus.COMPLETED:
            task.completed_at = datetime.now(UTC)
            db.commit()
            _notify_webhooks(db, task, "task.completed")
    except TableFormatError as exc:
        db.rollback()
        task = db.get(Task, uuid.UUID(task_id))
        if task is not None:
            task.status = TaskStatus.FAILED
            task.error_message = str(exc)
            task.completed_at = datetime.now(UTC)
            db.commit()
            _log_task_failure(db, task, str(exc))
            _notify_webhooks(db, task, "task.failed")
    except Exception as exc:
        db.rollback()
        task = db.get(Task, uuid.UUID(task_id))
        if task is not None:
            task.status = TaskStatus.FAILED
            task.error_message = str(exc)
            task.completed_at = datetime.now(UTC)
            db.commit()
            _log_task_failure(db, task, str(exc))
            _notify_webhooks(db, task, "task.failed")
        raise
    finally:
        db.close()


@celery_app.task(name="send_campaign")
def send_campaign_task(campaign_id: str) -> None:
    from app.services.campaign_service import process_campaign_send

    db = SessionLocal()
    try:
        process_campaign_send(db, uuid.UUID(campaign_id))
    finally:
        db.close()
