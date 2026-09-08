import uuid
from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, EmailStr, Field

from app.models.user import ApprovalStatus, UserRole

AllowedAccent = Literal["stone", "amber", "orange", "rose"]
AllowedLocale = Literal["ru", "en"]


class UserRegister(BaseModel):
    name: str = Field(min_length=1, max_length=255)
    email: EmailStr
    password: str = Field(min_length=8)


class UserLogin(BaseModel):
    email: EmailStr
    password: str


class UserRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    email: str
    name: str
    role: UserRole
    locale: str
    accent_color: str | None
    avatar_url: str | None
    approval_status: ApprovalStatus
    onboarding_completed: bool
    created_at: datetime


class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"


class RegisterPendingData(BaseModel):
    user: UserRead
    message: str = "Registration pending admin approval"


class AuthRegisterData(BaseModel):
    user: UserRead
    access_token: str
    token_type: str = "bearer"


class AuthLoginData(Token):
    pass


class UserUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=1, max_length=255)
    avatar_url: str | None = Field(default=None, max_length=512)
    locale: AllowedLocale | None = None
    accent_color: AllowedAccent | None = None
    onboarding_completed: bool | None = None
