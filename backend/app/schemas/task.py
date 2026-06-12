import uuid
from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field

from app.models.task import TaskStatus


class TaskRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    original_filename: str
    status: TaskStatus
    total_rows: int
    valid_count: int
    removed_count: int
    assignees: list[str] | None
    error_message: str | None
    created_at: datetime
    completed_at: datetime | None


class TaskListMeta(BaseModel):
    total: int
    page: int = 1
    per_page: int = 20


class TaskListData(BaseModel):
    items: list[TaskRead]


class TaskListResponse(BaseModel):
    data: TaskListData
    meta: TaskListMeta


class TaskDistributeRequest(BaseModel):
    assignees: list[str] = Field(min_length=1)
