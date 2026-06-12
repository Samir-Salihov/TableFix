import uuid

from pydantic import BaseModel, ConfigDict

from app.models.removed_lead import RemovalReason


class RemovedLeadRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    full_name: str
    email: str
    reason: RemovalReason


class AssigneeDistribution(BaseModel):
    name: str
    count: int


class TaskAnalytics(BaseModel):
    task_id: uuid.UUID
    original_filename: str
    total_rows: int
    valid_count: int
    removed_count: int
    duplicate_count: int
    removed_leads: list[RemovedLeadRead]
    distribution: list[AssigneeDistribution]
