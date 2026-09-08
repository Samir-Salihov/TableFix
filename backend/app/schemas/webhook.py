import uuid
from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, HttpUrl

WebhookEvent = Literal["task.completed", "task.failed"]


class WebhookCreate(BaseModel):
    url: HttpUrl
    events: list[WebhookEvent] = Field(min_length=1)
    is_active: bool = True


class WebhookLogRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    webhook_config_id: uuid.UUID
    event: str
    payload: dict
    status_code: int | None
    attempt: int
    created_at: datetime


class WebhookRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    url: str
    events: list[str]
    is_active: bool
    created_at: datetime
    logs: list[WebhookLogRead] = Field(default_factory=list)


class WebhookListData(BaseModel):
    items: list[WebhookRead]


class WebhookListMeta(BaseModel):
    total: int


class WebhookListResponse(BaseModel):
    data: WebhookListData
    meta: WebhookListMeta


class WebhookTestResult(BaseModel):
    status_code: int | None
    success: bool
