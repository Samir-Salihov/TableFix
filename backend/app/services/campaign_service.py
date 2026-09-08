import uuid
from collections import defaultdict
from datetime import UTC, datetime
from pathlib import Path

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import Session

from app.core.config import settings
from app.models.campaign import (
    AssigneeProfile,
    CampaignMode,
    CampaignStatus,
    EmailCampaign,
    EmailCampaignLog,
    MessageTemplate,
)
from app.models.task import PipelineStage, Task, TaskStatus
from app.models.user import User
from app.schemas.campaign import CampaignCreate, MessageTemplateCreate
from app.services.assignee_service import AssigneeNotFoundError
from app.services.email_sender import (
    GmailNotConfiguredError,
    GmailNotConnectedError,
    create_gmail_draft,
    exchange_code_for_tokens,
    send_gmail_bcc,
)
from app.services.table_processor import _load_cleaned_rows
from app.services.task_exceptions import TaskAccessDeniedError, TaskNotFoundError, TaskNotReadyError


class CampaignError(Exception):
    pass


async def list_message_templates(db: AsyncSession, user: User) -> list[MessageTemplate]:
    result = await db.execute(
        select(MessageTemplate)
        .where(MessageTemplate.user_id == user.id)
        .order_by(MessageTemplate.created_at.desc())
    )
    return list(result.scalars().all())


async def create_message_template(
    db: AsyncSession,
    user: User,
    payload: MessageTemplateCreate,
) -> MessageTemplate:
    template = MessageTemplate(
        user_id=user.id,
        name=payload.name.strip(),
        subject=payload.subject.strip(),
        body_html=payload.body_html,
        body_text=payload.body_text,
    )
    db.add(template)
    await db.commit()
    await db.refresh(template)
    return template


async def _get_task_for_user(db: AsyncSession, user: User, task_id: uuid.UUID) -> Task:
    task = await db.get(Task, task_id)
    if task is None:
        raise TaskNotFoundError
    if task.user_id != user.id:
        raise TaskAccessDeniedError
    if task.status != TaskStatus.COMPLETED:
        raise TaskNotReadyError
    if task.assignees is None:
        raise CampaignError("Task must be distributed before mailing")
    return task


async def create_campaign(
    db: AsyncSession,
    user: User,
    payload: CampaignCreate,
) -> EmailCampaign:
    await _get_task_for_user(db, user, payload.task_id)
    campaign = EmailCampaign(
        task_id=payload.task_id,
        user_id=user.id,
        mode=CampaignMode(payload.mode),
        sender_assignee_id=payload.sender_assignee_id,
        template_id=payload.template_id,
        subject=payload.subject.strip(),
        body_html=payload.body_html,
        body_text=payload.body_text,
        status=CampaignStatus.DRAFT,
    )
    db.add(campaign)
    await db.commit()
    await db.refresh(campaign)
    return campaign


async def get_campaign(
    db: AsyncSession,
    user: User,
    campaign_id: uuid.UUID,
) -> EmailCampaign:
    campaign = await db.get(EmailCampaign, campaign_id)
    if campaign is None or campaign.user_id != user.id:
        raise CampaignError("Campaign not found")
    return campaign


def _group_leads_by_assignee(task: Task) -> dict[str, list[str]]:
    task_dir = Path(task.file_path).parent
    rows = _load_cleaned_rows(task_dir)
    grouped: dict[str, list[str]] = defaultdict(list)
    for row in rows:
        if row.assignee:
            grouped[row.assignee].append(row.email)
        elif row.email:
            grouped["__all__"].append(row.email)
    return grouped


def _resolve_sender_profile(
    db: Session,
    user_id: uuid.UUID,
    profile_id: uuid.UUID | None,
    assignee_details: list | None,
    assignee_name: str | None = None,
) -> AssigneeProfile:
    if profile_id is not None:
        profile = db.get(AssigneeProfile, profile_id)
        if profile is None or profile.user_id != user_id:
            raise CampaignError("Sender profile not found")
        return profile

    if assignee_details and assignee_name:
        for detail in assignee_details:
            if detail.get("name") == assignee_name:
                email = detail.get("email", "").lower()
                result = db.execute(
                    select(AssigneeProfile).where(
                        AssigneeProfile.user_id == user_id,
                        AssigneeProfile.email == email,
                    )
                )
                profile = result.scalar_one_or_none()
                if profile is not None:
                    return profile

    raise CampaignError("Sender profile not found")


def _chunk_emails(emails: list[str], batch_size: int) -> list[list[str]]:
    return [emails[i : i + batch_size] for i in range(0, len(emails), batch_size)]


def process_campaign_draft(db: Session, campaign_id: uuid.UUID) -> EmailCampaign:
    campaign = db.get(EmailCampaign, campaign_id)
    if campaign is None:
        raise CampaignError("Campaign not found")

    task = db.get(Task, campaign.task_id)
    if task is None:
        raise CampaignError("Task not found")

    task.pipeline_stage = PipelineStage.DRAFTING
    campaign.status = CampaignStatus.QUEUED
    db.commit()

    draft_ids: list[str] = []
    grouped = _group_leads_by_assignee(task)
    batch_size = settings.GMAIL_BCC_BATCH_SIZE

    try:
        if campaign.mode == CampaignMode.PER_ASSIGNEE:
            for assignee_name, emails in grouped.items():
                if assignee_name == "__all__":
                    continue
                profile = _resolve_sender_profile(
                    db,
                    campaign.user_id,
                    campaign.sender_assignee_id,
                    task.assignee_details,
                    assignee_name,
                )
                if not profile.gmail_refresh_token_enc:
                    raise GmailNotConnectedError(f"Gmail not connected for {profile.name}")

                for batch in _chunk_emails(emails, batch_size):
                    draft_id = create_gmail_draft(
                        profile.gmail_refresh_token_enc,
                        profile.email,
                        campaign.subject,
                        campaign.body_html,
                        campaign.body_text,
                        batch,
                    )
                    draft_ids.append(draft_id)
        else:
            profile = _resolve_sender_profile(
                db,
                campaign.user_id,
                campaign.sender_assignee_id,
                task.assignee_details,
            )
            if not profile.gmail_refresh_token_enc:
                raise GmailNotConnectedError(f"Gmail not connected for {profile.name}")

            all_emails = [email for emails in grouped.values() for email in emails]
            for batch in _chunk_emails(all_emails, batch_size):
                draft_id = create_gmail_draft(
                    profile.gmail_refresh_token_enc,
                    profile.email,
                    campaign.subject,
                    campaign.body_html,
                    campaign.body_text,
                    batch,
                )
                draft_ids.append(draft_id)

        campaign.gmail_draft_ids = draft_ids
        campaign.status = CampaignStatus.DRAFT
        task.pipeline_stage = PipelineStage.READY
        db.commit()
        db.refresh(campaign)
        return campaign
    except (GmailNotConfiguredError, GmailNotConnectedError) as exc:
        campaign.status = CampaignStatus.FAILED
        task.pipeline_stage = PipelineStage.PARTIAL_FAILURE
        db.commit()
        raise CampaignError(str(exc)) from exc


def process_campaign_send(db: Session, campaign_id: uuid.UUID) -> EmailCampaign:
    campaign = db.get(EmailCampaign, campaign_id)
    if campaign is None:
        raise CampaignError("Campaign not found")

    task = db.get(Task, campaign.task_id)
    if task is None:
        raise CampaignError("Task not found")

    task.pipeline_stage = PipelineStage.SENDING
    campaign.status = CampaignStatus.SENDING
    db.commit()

    sent_count = 0
    failed_count = 0
    grouped = _group_leads_by_assignee(task)
    batch_size = settings.GMAIL_BCC_BATCH_SIZE
    batch_index = 0

    try:
        if campaign.mode == CampaignMode.PER_ASSIGNEE:
            for assignee_name, emails in grouped.items():
                if assignee_name == "__all__":
                    continue
                profile = _resolve_sender_profile(
                    db,
                    campaign.user_id,
                    campaign.sender_assignee_id,
                    task.assignee_details,
                    assignee_name,
                )
                if not profile.gmail_refresh_token_enc:
                    raise GmailNotConnectedError(f"Gmail not connected for {profile.name}")

                for batch in _chunk_emails(emails, batch_size):
                    try:
                        send_gmail_bcc(
                            profile.gmail_refresh_token_enc,
                            profile.email,
                            campaign.subject,
                            campaign.body_html,
                            campaign.body_text,
                            batch,
                        )
                        for recipient in batch:
                            db.add(
                                EmailCampaignLog(
                                    campaign_id=campaign.id,
                                    recipient_email=recipient,
                                    assignee_name=assignee_name,
                                    status="sent",
                                    batch_index=batch_index,
                                )
                            )
                            sent_count += 1
                    except Exception as exc:
                        for recipient in batch:
                            db.add(
                                EmailCampaignLog(
                                    campaign_id=campaign.id,
                                    recipient_email=recipient,
                                    assignee_name=assignee_name,
                                    status="failed",
                                    error=str(exc),
                                    batch_index=batch_index,
                                )
                            )
                            failed_count += 1
                    batch_index += 1
        else:
            profile = _resolve_sender_profile(
                db,
                campaign.user_id,
                campaign.sender_assignee_id,
                task.assignee_details,
            )
            if not profile.gmail_refresh_token_enc:
                raise GmailNotConnectedError(f"Gmail not connected for {profile.name}")

            all_emails = [email for emails in grouped.values() for email in emails]
            for batch in _chunk_emails(all_emails, batch_size):
                try:
                    send_gmail_bcc(
                        profile.gmail_refresh_token_enc,
                        profile.email,
                        campaign.subject,
                        campaign.body_html,
                        campaign.body_text,
                        batch,
                    )
                    for recipient in batch:
                        db.add(
                            EmailCampaignLog(
                                campaign_id=campaign.id,
                                recipient_email=recipient,
                                status="sent",
                                batch_index=batch_index,
                            )
                        )
                        sent_count += 1
                except Exception as exc:
                    for recipient in batch:
                        db.add(
                            EmailCampaignLog(
                                campaign_id=campaign.id,
                                recipient_email=recipient,
                                status="failed",
                                error=str(exc),
                                batch_index=batch_index,
                            )
                        )
                        failed_count += 1
                batch_index += 1

        campaign.stats = {"sent": sent_count, "failed": failed_count}
        campaign.completed_at = datetime.now(UTC)
        if failed_count > 0 and sent_count > 0:
            campaign.status = CampaignStatus.PARTIAL_FAILURE
            task.pipeline_stage = PipelineStage.PARTIAL_FAILURE
        elif failed_count > 0:
            campaign.status = CampaignStatus.FAILED
            task.pipeline_stage = PipelineStage.PARTIAL_FAILURE
        else:
            campaign.status = CampaignStatus.SENT
            task.pipeline_stage = PipelineStage.SENT

        db.commit()
        db.refresh(campaign)
        return campaign
    except (GmailNotConfiguredError, GmailNotConnectedError) as exc:
        campaign.status = CampaignStatus.FAILED
        task.pipeline_stage = PipelineStage.PARTIAL_FAILURE
        db.commit()
        raise CampaignError(str(exc)) from exc


async def list_campaign_logs(
    db: AsyncSession,
    user: User,
    campaign_id: uuid.UUID,
) -> list[EmailCampaignLog]:
    campaign = await get_campaign(db, user, campaign_id)
    result = await db.execute(
        select(EmailCampaignLog)
        .where(EmailCampaignLog.campaign_id == campaign.id)
        .order_by(EmailCampaignLog.created_at.desc())
    )
    return list(result.scalars().all())


def connect_gmail_from_code(
    db: Session,
    user_id: uuid.UUID,
    assignee_id: uuid.UUID,
    code: str,
) -> AssigneeProfile:
    profile = db.get(AssigneeProfile, assignee_id)
    if profile is None or profile.user_id != user_id:
        raise AssigneeNotFoundError

    refresh_token_enc = exchange_code_for_tokens(code)
    profile.gmail_refresh_token_enc = refresh_token_enc
    profile.gmail_connected = True
    db.commit()
    db.refresh(profile)
    return profile
