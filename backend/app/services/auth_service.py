import uuid
from datetime import UTC, datetime

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.security import (
    encrypt_registration_password,
    hash_password,
    verify_password,
)
from app.models.blocked_email import BlockedEmail
from app.models.user import ApprovalStatus, AuthProvider, User
from app.services.exceptions import (
    EmailAlreadyApprovedError,
    EmailBlockedError,
    EmailPendingApprovalError,
    InvalidCredentialsError,
    UserAlreadyExistsError,
    UserBlockedError,
    UserNotApprovedError,
    UserPendingApprovalError,
)


def normalize_email(email: str) -> str:
    return email.strip().lower()


async def is_email_blocked(db: AsyncSession, email: str) -> bool:
    normalized = normalize_email(email)
    result = await db.execute(
        select(BlockedEmail.id).where(BlockedEmail.email == normalized)
    )
    return result.scalar_one_or_none() is not None


async def get_user_by_email(db: AsyncSession, email: str) -> User | None:
    result = await db.execute(select(User).where(User.email == normalize_email(email)))
    return result.scalar_one_or_none()


async def get_user_by_id(db: AsyncSession, user_id: uuid.UUID) -> User | None:
    result = await db.execute(select(User).where(User.id == user_id))
    return result.scalar_one_or_none()


async def register_user(db: AsyncSession, email: str, password: str, name: str) -> User:
    normalized_email = normalize_email(email)

    if await is_email_blocked(db, normalized_email):
        raise EmailBlockedError

    existing = await get_user_by_email(db, normalized_email)
    if existing is not None:
        if existing.approval_status == ApprovalStatus.PENDING:
            raise EmailPendingApprovalError
        if existing.approval_status == ApprovalStatus.APPROVED:
            raise EmailAlreadyApprovedError
        raise EmailBlockedError

    user = User(
        email=normalized_email,
        name=name.strip(),
        password_hash=hash_password(password),
        registration_password_encrypted=encrypt_registration_password(password),
        provider=AuthProvider.CREDENTIALS,
        approval_status=ApprovalStatus.PENDING,
        onboarding_completed=False,
    )
    db.add(user)
    await db.commit()
    await db.refresh(user)
    return user


async def authenticate_user(db: AsyncSession, email: str, password: str) -> User:
    user = await get_user_by_email(db, email)
    if user is None or user.password_hash is None:
        raise InvalidCredentialsError
    if not verify_password(password, user.password_hash):
        raise InvalidCredentialsError
    if user.approval_status == ApprovalStatus.PENDING:
        raise UserPendingApprovalError
    if user.approval_status == ApprovalStatus.REJECTED or user.is_blocked:
        raise UserBlockedError
    if user.approval_status != ApprovalStatus.APPROVED:
        raise UserNotApprovedError
    return user


async def record_login(db: AsyncSession, user: User) -> None:
    user.last_login_at = datetime.now(UTC)
    await db.commit()
