import uuid
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_current_user, get_db
from app.models.user import User
from app.schemas.common import ApiResponse
from app.models.webhook import WebhookConfig
from app.schemas.webhook import (
    WebhookCreate,
    WebhookListData,
    WebhookListMeta,
    WebhookListResponse,
    WebhookLogRead,
    WebhookRead,
    WebhookTestResult,
)
from app.services.webhook_exceptions import WebhookAccessDeniedError, WebhookNotFoundError
from app.services.webhook_service import (
    create_webhook,
    delete_webhook,
    list_webhooks,
    test_webhook,
)

router = APIRouter(prefix="/webhooks", tags=["webhooks"])


def _webhook_to_read(webhook: WebhookConfig) -> WebhookRead:
    logs = getattr(webhook, "logs", None) or []
    return WebhookRead(
        id=webhook.id,
        url=webhook.url,
        events=list(webhook.events),
        is_active=webhook.is_active,
        created_at=webhook.created_at,
        logs=[WebhookLogRead.model_validate(log) for log in logs],
    )


@router.get("", response_model=WebhookListResponse)
async def list_webhooks_route(
    db: Annotated[AsyncSession, Depends(get_db)],
    current_user: Annotated[User, Depends(get_current_user)],
) -> WebhookListResponse:
    webhooks = await list_webhooks(db, current_user.id)
    items = [_webhook_to_read(w) for w in webhooks]
    return WebhookListResponse(
        data=WebhookListData(items=items),
        meta=WebhookListMeta(total=len(items)),
    )


@router.post("", response_model=ApiResponse[WebhookRead])
async def create_webhook_route(
    body: WebhookCreate,
    db: Annotated[AsyncSession, Depends(get_db)],
    current_user: Annotated[User, Depends(get_current_user)],
) -> ApiResponse[WebhookRead]:
    webhook = await create_webhook(db, current_user.id, body)
    return ApiResponse(data=_webhook_to_read(webhook))


@router.post("/{webhook_id}/test", response_model=ApiResponse[WebhookTestResult])
async def test_webhook_route(
    webhook_id: uuid.UUID,
    db: Annotated[AsyncSession, Depends(get_db)],
    current_user: Annotated[User, Depends(get_current_user)],
) -> ApiResponse[WebhookTestResult]:
    try:
        status_code, success = await test_webhook(db, current_user.id, webhook_id)
    except WebhookNotFoundError:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={"detail": "Webhook not found", "code": "WEBHOOK_NOT_FOUND"},
        ) from None
    except WebhookAccessDeniedError:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail={"detail": "Access denied", "code": "WEBHOOK_ACCESS_DENIED"},
        ) from None

    return ApiResponse(
        data=WebhookTestResult(status_code=status_code, success=success),
    )


@router.delete("/{webhook_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_webhook_route(
    webhook_id: uuid.UUID,
    db: Annotated[AsyncSession, Depends(get_db)],
    current_user: Annotated[User, Depends(get_current_user)],
) -> None:
    try:
        await delete_webhook(db, current_user.id, webhook_id)
    except WebhookNotFoundError:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={"detail": "Webhook not found", "code": "WEBHOOK_NOT_FOUND"},
        ) from None
    except WebhookAccessDeniedError:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail={"detail": "Access denied", "code": "WEBHOOK_ACCESS_DENIED"},
        ) from None
