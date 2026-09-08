import uuid
from datetime import datetime

from pydantic import BaseModel, ConfigDict, EmailStr, Field


class AssigneeProfileCreate(BaseModel):
    name: str = Field(min_length=1, max_length=255)
    email: EmailStr


class AssigneeProfileUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=1, max_length=255)
    email: EmailStr | None = None


class AssigneeProfileRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    name: str
    email: str
    gmail_connected: bool
    created_at: datetime


class MessageTemplateCreate(BaseModel):
    name: str = Field(min_length=1, max_length=255)
    subject: str = Field(min_length=1, max_length=512)
    body_html: str = Field(min_length=1)
    body_text: str = Field(min_length=1)


class MessageTemplateRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    name: str
    subject: str
    body_html: str
    body_text: str
    created_at: datetime


class CampaignCreate(BaseModel):
    task_id: uuid.UUID
    mode: str = Field(pattern="^(per_assignee|single_sender)$")
    sender_assignee_id: uuid.UUID | None = None
    template_id: uuid.UUID | None = None
    subject: str = Field(min_length=1, max_length=512)
    body_html: str = Field(min_length=1)
    body_text: str = Field(min_length=1)


class CampaignRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    task_id: uuid.UUID
    mode: str
    sender_assignee_id: uuid.UUID | None
    template_id: uuid.UUID | None
    subject: str
    body_html: str
    body_text: str
    status: str
    stats: dict | None
    gmail_draft_ids: list | None
    created_at: datetime
    completed_at: datetime | None


class CampaignLogRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    recipient_email: str
    assignee_name: str | None
    status: str
    error: str | None
    batch_index: int
    created_at: datetime
