import uuid
from datetime import date, datetime

from pydantic import BaseModel, ConfigDict, Field

from app.models.system_log import LogLevel, LogType
from app.models.user import ApprovalStatus, UserRole


class AdminUserRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    email: str
    name: str
    role: UserRole
    is_blocked: bool
    approval_status: ApprovalStatus
    onboarding_completed: bool
    created_at: datetime
    last_login_at: datetime | None
    task_count: int = 0
    has_stored_password: bool = False


class AdminUserPasswordRead(BaseModel):
    password: str


class AdminUserListMeta(BaseModel):
    total: int
    page: int
    per_page: int


class AdminUserListData(BaseModel):
    items: list[AdminUserRead]


class AdminUserListResponse(BaseModel):
    data: AdminUserListData
    meta: AdminUserListMeta


class AdminRoleUpdate(BaseModel):
    role: UserRole


class AdminBlockUpdate(BaseModel):
    is_blocked: bool


class DailyStat(BaseModel):
    date: date
    tables_processed: int
    leads_cleaned: int
    removed_count: int


class UserDailyStat(BaseModel):
    date: date
    signups: int


class GlobalAnalytics(BaseModel):
    total_tables: int
    total_leads_cleaned: int
    junk_rate_percent: float
    daily_stats: list[DailyStat]
    total_users: int = 0
    active_users_7d: int = 0
    pending_users: int = 0
    new_users_30d: int = 0
    daily_user_signups: list[UserDailyStat] = []


class SystemLogRead(BaseModel):
    id: uuid.UUID
    log_type: LogType
    level: LogLevel
    message: str
    user_id: uuid.UUID | None
    metadata: dict | None = None
    created_at: datetime


class SystemLogListMeta(BaseModel):
    total: int
    page: int
    per_page: int


class SystemLogListData(BaseModel):
    items: list[SystemLogRead]


class SystemLogListResponse(BaseModel):
    data: SystemLogListData
    meta: SystemLogListMeta


class ValidationSettingsRead(BaseModel):
    smtp_enabled: bool
    junk_words: list[str]
    updated_at: datetime


class ValidationSettingsUpdate(BaseModel):
    smtp_enabled: bool
    junk_words: list[str] = Field(min_length=1)
