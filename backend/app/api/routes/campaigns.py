import uuid
from typing import Annotated
from urllib.parse import urlencode

from fastapi import APIRouter, Depends, HTTPException, Query, status
from fastapi.responses import RedirectResponse
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_current_user, get_db
from app.core.config import settings
from app.models.campaign import EmailCampaign
from app.models.user import User
from app.schemas.campaign import (
    AssigneeProfileCreate,
    AssigneeProfileRead,
    AssigneeProfileUpdate,
    CampaignCreate,
    CampaignLogRead,
    CampaignRead,
    MessageTemplateCreate,
    MessageTemplateRead,
)
from app.schemas.common import ApiResponse
from app.services.assignee_service import (
    AssigneeNotFoundError,
    create_assignee_profile,
    delete_assignee_profile,
    get_assignee_profile,
    list_assignee_profiles,
    update_assignee_profile,
)
from app.services.campaign_service import (
    CampaignError,
    connect_gmail_from_code,
    create_campaign,
    create_message_template,
    get_campaign,
    list_campaign_logs,
    list_message_templates,
    process_campaign_draft,
    process_campaign_send,
)
from app.services.email_sender import get_authorization_url

router = APIRouter(tags=["campaigns"])


@router.get("/assignees", response_model=ApiResponse[list[AssigneeProfileRead]])
async def list_assignees_route(
    db: Annotated[AsyncSession, Depends(get_db)],
    current_user: Annotated[User, Depends(get_current_user)],
) -> ApiResponse[list[AssigneeProfileRead]]:
    profiles = await list_assignee_profiles(db, current_user)
    return ApiResponse(data=[AssigneeProfileRead.model_validate(p) for p in profiles])


@router.post("/assignees", response_model=ApiResponse[AssigneeProfileRead])
async def create_assignee_route(
    body: AssigneeProfileCreate,
    db: Annotated[AsyncSession, Depends(get_db)],
    current_user: Annotated[User, Depends(get_current_user)],
) -> ApiResponse[AssigneeProfileRead]:
    profile = await create_assignee_profile(db, current_user, body)
    return ApiResponse(data=AssigneeProfileRead.model_validate(profile))


@router.put("/assignees/{profile_id}", response_model=ApiResponse[AssigneeProfileRead])
async def update_assignee_route(
    profile_id: uuid.UUID,
    body: AssigneeProfileUpdate,
    db: Annotated[AsyncSession, Depends(get_db)],
    current_user: Annotated[User, Depends(get_current_user)],
) -> ApiResponse[AssigneeProfileRead]:
    try:
        profile = await update_assignee_profile(db, current_user, profile_id, body)
    except AssigneeNotFoundError:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Assignee not found") from None
    return ApiResponse(data=AssigneeProfileRead.model_validate(profile))


@router.delete("/assignees/{profile_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_assignee_route(
    profile_id: uuid.UUID,
    db: Annotated[AsyncSession, Depends(get_db)],
    current_user: Annotated[User, Depends(get_current_user)],
) -> None:
    try:
        await delete_assignee_profile(db, current_user, profile_id)
    except AssigneeNotFoundError:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Assignee not found") from None


@router.get("/assignees/{profile_id}/gmail/connect", response_model=ApiResponse[dict[str, str]])
async def connect_gmail_route(
    profile_id: uuid.UUID,
    db: Annotated[AsyncSession, Depends(get_db)],
    current_user: Annotated[User, Depends(get_current_user)],
) -> ApiResponse[dict[str, str]]:
    try:
        await get_assignee_profile(db, current_user, profile_id)
    except AssigneeNotFoundError:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Assignee not found") from None

    try:
        url = get_authorization_url(str(profile_id))
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=str(exc),
        ) from exc
    return ApiResponse(data={"authorization_url": url})


@router.get("/gmail/callback")
async def gmail_callback_route(
    code: Annotated[str, Query()],
    state: Annotated[str, Query()],
):
    from app.core.sync_database import SessionLocal
    from app.models.campaign import AssigneeProfile

    try:
        assignee_id = uuid.UUID(state)
    except ValueError:
        params = urlencode({"gmail": "error", "message": "Invalid state"})
        return RedirectResponse(f"{settings.FRONTEND_URL}/settings?{params}")

    sync_db = SessionLocal()
    try:
        profile = sync_db.get(AssigneeProfile, assignee_id)
        if profile is None:
            params = urlencode({"gmail": "error", "message": "Assignee not found"})
            return RedirectResponse(f"{settings.FRONTEND_URL}/settings?{params}")
        connect_gmail_from_code(sync_db, profile.user_id, assignee_id, code)
    except Exception as exc:
        params = urlencode({"gmail": "error", "message": str(exc)})
        return RedirectResponse(f"{settings.FRONTEND_URL}/settings?{params}")
    finally:
        sync_db.close()

    params = urlencode({"gmail": "connected", "assignee_id": str(assignee_id)})
    return RedirectResponse(f"{settings.FRONTEND_URL}/settings?{params}")


@router.get("/message-templates", response_model=ApiResponse[list[MessageTemplateRead]])
async def list_templates_route(
    db: Annotated[AsyncSession, Depends(get_db)],
    current_user: Annotated[User, Depends(get_current_user)],
) -> ApiResponse[list[MessageTemplateRead]]:
    templates = await list_message_templates(db, current_user)
    return ApiResponse(data=[MessageTemplateRead.model_validate(t) for t in templates])


@router.post("/message-templates", response_model=ApiResponse[MessageTemplateRead])
async def create_template_route(
    body: MessageTemplateCreate,
    db: Annotated[AsyncSession, Depends(get_db)],
    current_user: Annotated[User, Depends(get_current_user)],
) -> ApiResponse[MessageTemplateRead]:
    template = await create_message_template(db, current_user, body)
    return ApiResponse(data=MessageTemplateRead.model_validate(template))


@router.post("/campaigns", response_model=ApiResponse[CampaignRead])
async def create_campaign_route(
    body: CampaignCreate,
    db: Annotated[AsyncSession, Depends(get_db)],
    current_user: Annotated[User, Depends(get_current_user)],
) -> ApiResponse[CampaignRead]:
    try:
        campaign = await create_campaign(db, current_user, body)
    except CampaignError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)) from None
    return ApiResponse(data=CampaignRead.model_validate(campaign))


@router.get("/campaigns/{campaign_id}", response_model=ApiResponse[CampaignRead])
async def get_campaign_route(
    campaign_id: uuid.UUID,
    db: Annotated[AsyncSession, Depends(get_db)],
    current_user: Annotated[User, Depends(get_current_user)],
) -> ApiResponse[CampaignRead]:
    try:
        campaign = await get_campaign(db, current_user, campaign_id)
    except CampaignError:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Campaign not found") from None
    return ApiResponse(data=CampaignRead.model_validate(campaign))


@router.get("/campaigns/task/{task_id}", response_model=ApiResponse[CampaignRead | None])
async def get_campaign_by_task_route(
    task_id: uuid.UUID,
    db: Annotated[AsyncSession, Depends(get_db)],
    current_user: Annotated[User, Depends(get_current_user)],
) -> ApiResponse[CampaignRead | None]:
    result = await db.execute(
        select(EmailCampaign)
        .where(EmailCampaign.task_id == task_id, EmailCampaign.user_id == current_user.id)
        .order_by(EmailCampaign.created_at.desc())
        .limit(1)
    )
    campaign = result.scalar_one_or_none()
    if campaign is None:
        return ApiResponse(data=None)
    return ApiResponse(data=CampaignRead.model_validate(campaign))


@router.post("/campaigns/{campaign_id}/draft", response_model=ApiResponse[CampaignRead])
async def create_draft_route(
    campaign_id: uuid.UUID,
    db: Annotated[AsyncSession, Depends(get_db)],
    current_user: Annotated[User, Depends(get_current_user)],
) -> ApiResponse[CampaignRead]:
    await get_campaign(db, current_user, campaign_id)

    from app.core.sync_database import SessionLocal

    sync_db = SessionLocal()
    try:
        process_campaign_draft(sync_db, campaign_id)
    except CampaignError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)) from None
    finally:
        sync_db.close()

    refreshed = await get_campaign(db, current_user, campaign_id)
    return ApiResponse(data=CampaignRead.model_validate(refreshed))


@router.post("/campaigns/{campaign_id}/send", response_model=ApiResponse[CampaignRead])
async def send_campaign_route(
    campaign_id: uuid.UUID,
    db: Annotated[AsyncSession, Depends(get_db)],
    current_user: Annotated[User, Depends(get_current_user)],
) -> ApiResponse[CampaignRead]:
    await get_campaign(db, current_user, campaign_id)

    from app.core.sync_database import SessionLocal

    sync_db = SessionLocal()
    try:
        process_campaign_send(sync_db, campaign_id)
    except CampaignError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)) from None
    finally:
        sync_db.close()

    refreshed = await get_campaign(db, current_user, campaign_id)
    return ApiResponse(data=CampaignRead.model_validate(refreshed))


@router.get("/campaigns/{campaign_id}/logs", response_model=ApiResponse[list[CampaignLogRead]])
async def campaign_logs_route(
    campaign_id: uuid.UUID,
    db: Annotated[AsyncSession, Depends(get_db)],
    current_user: Annotated[User, Depends(get_current_user)],
) -> ApiResponse[list[CampaignLogRead]]:
    logs = await list_campaign_logs(db, current_user, campaign_id)
    return ApiResponse(data=[CampaignLogRead.model_validate(log) for log in logs])
