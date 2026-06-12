import uuid
from datetime import datetime
from pydantic import BaseModel, ConfigDict, Field


class FilterSteps(BaseModel):
    syntax: bool = True
    gmail_only: bool = True
    junk_pattern: bool = True
    duplicate: bool = True
    smtp: bool = True


class FilterConfig(BaseModel):
    steps: FilterSteps = Field(default_factory=FilterSteps)
    custom_junk_patterns: list[str] = Field(default_factory=list)
    domain_whitelist: list[str] = Field(default_factory=list)
    domain_blacklist: list[str] = Field(default_factory=list)


DEFAULT_FILTER_CONFIG = FilterConfig()


class TemplateCreate(BaseModel):
    name: str = Field(min_length=1, max_length=255)
    description: str | None = None
    config: FilterConfig = Field(default_factory=FilterConfig)
    is_global: bool = False


class TemplateUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=1, max_length=255)
    description: str | None = None
    config: FilterConfig | None = None
    is_global: bool | None = None


class TemplateRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    user_id: uuid.UUID | None
    name: str
    description: str | None
    config: FilterConfig
    is_global: bool
    created_at: datetime


class TemplateListData(BaseModel):
    items: list[TemplateRead]


class TemplateListMeta(BaseModel):
    total: int


class TemplateListResponse(BaseModel):
    data: TemplateListData
    meta: TemplateListMeta
