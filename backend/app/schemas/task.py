import uuid
from datetime import datetime

from pydantic import BaseModel, ConfigDict, EmailStr, Field

from app.models.task import PipelineStage, TaskStatus


class AssigneeDetail(BaseModel):
    name: str = Field(min_length=1, max_length=255)
    email: EmailStr


class TaskRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    original_filename: str
    status: TaskStatus
    pipeline_stage: PipelineStage
    total_rows: int
    valid_count: int
    removed_count: int
    assignees: list[str] | None
    assignee_details: list[AssigneeDetail] | None
    format_config: dict | None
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
    assignee_details: list[AssigneeDetail] | None = None
