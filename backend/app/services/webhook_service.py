import time
import uuid
from datetime import UTC, datetime

import httpx
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import Session, selectinload

from app.models.task import Task
from app.models.webhook import WebhookConfig, WebhookLog
from app.schemas.webhook import WebhookCreate
from app.services.webhook_exceptions import WebhookAccessDeniedError, WebhookNotFoundError

MAX_RETRIES = 3
REQUEST_TIMEOUT_SEC = 10.0
LOGS_PER_CONFIG = 50


async def list_webhooks(db: AsyncSession, user_id: uuid.UUID) -> list[WebhookConfig]:
    result = await db.execute(
        select(WebhookConfig)
        .where(WebhookConfig.user_id == user_id)
        .options(selectinload(WebhookConfig.logs))
        .order_by(WebhookConfig.created_at.desc())
    )
    configs = list(result.scalars().unique().all())
    for config in configs:
        config.logs.sort(key=lambda log: log.created_at, reverse=True)
        config.logs = config.logs[:LOGS_PER_CONFIG]
    return configs


async def create_webhook(
    db: AsyncSession,
    user_id: uuid.UUID,
    data: WebhookCreate,
) -> WebhookConfig:
    webhook = WebhookConfig(
        user_id=user_id,
        url=str(data.url),
        events=list(data.events),
        is_active=data.is_active,
    )
    db.add(webhook)
    await db.commit()
    await db.refresh(webhook)
    webhook.logs = []
    return webhook


async def test_webhook(
    db: AsyncSession,
    user_id: uuid.UUID,
    webhook_id: uuid.UUID,
) -> tuple[int | None, bool]:
    webhook = await db.get(WebhookConfig, webhook_id)
    if webhook is None:
        raise WebhookNotFoundError
    if webhook.user_id != user_id:
        raise WebhookAccessDeniedError

    payload = _build_test_payload()
    status_code = _send_webhook(webhook.url, payload)
    success = status_code is not None and 200 <= status_code < 300

    db.add(
        WebhookLog(
            webhook_config_id=webhook.id,
            event="test.ping",
            payload=payload,
            status_code=status_code,
            attempt=1,
        )
    )
    await db.commit()

    return status_code, success


async def delete_webhook(
    db: AsyncSession,
    user_id: uuid.UUID,
    webhook_id: uuid.UUID,
) -> None:
    webhook = await db.get(WebhookConfig, webhook_id)
    if webhook is None:
        raise WebhookNotFoundError
    if webhook.user_id != user_id:
        raise WebhookAccessDeniedError
    await db.delete(webhook)
    await db.commit()


def _build_test_payload() -> dict:
    return {
        "event": "test.ping",
        "taskId": None,
        "stats": {
            "total": 0,
            "valid": 0,
            "removed": 0,
        },
        "timestamp": datetime.now(UTC).isoformat(),
    }


def _build_payload(event: str, task: Task) -> dict:
    return {
        "event": event,
        "taskId": str(task.id),
        "stats": {
            "total": task.total_rows,
            "valid": task.valid_count,
            "removed": task.removed_count,
        },
        "timestamp": datetime.now(UTC).isoformat(),
    }


def _send_webhook(url: str, payload: dict) -> int | None:
    try:
        response = httpx.post(url, json=payload, timeout=REQUEST_TIMEOUT_SEC)
        return response.status_code
    except httpx.HTTPError:
        return None


def dispatch_webhooks(db: Session, user_id: uuid.UUID, event: str, task: Task) -> None:
    result = db.execute(
        select(WebhookConfig).where(
            WebhookConfig.user_id == user_id,
            WebhookConfig.is_active.is_(True),
        )
    )
    configs = list(result.scalars().all())
    payload = _build_payload(event, task)

    for config in configs:
        if event not in config.events:
            continue

        for attempt in range(1, MAX_RETRIES + 1):
            status_code = _send_webhook(config.url, payload)
            db.add(
                WebhookLog(
                    webhook_config_id=config.id,
                    event=event,
                    payload=payload,
                    status_code=status_code,
                    attempt=attempt,
                )
            )
            db.commit()

            if status_code is not None and 200 <= status_code < 300:
                break

            if attempt < MAX_RETRIES:
                time.sleep(2 ** (attempt - 1))
