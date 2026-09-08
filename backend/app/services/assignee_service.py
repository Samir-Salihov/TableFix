import uuid

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.campaign import AssigneeProfile
from app.models.user import User
from app.schemas.campaign import AssigneeProfileCreate, AssigneeProfileUpdate


class AssigneeNotFoundError(Exception):
    pass


async def list_assignee_profiles(db: AsyncSession, user: User) -> list[AssigneeProfile]:
    result = await db.execute(
        select(AssigneeProfile)
        .where(AssigneeProfile.user_id == user.id)
        .order_by(AssigneeProfile.name.asc())
    )
    return list(result.scalars().all())


async def create_assignee_profile(
    db: AsyncSession,
    user: User,
    payload: AssigneeProfileCreate,
) -> AssigneeProfile:
    profile = AssigneeProfile(
        user_id=user.id,
        name=payload.name.strip(),
        email=str(payload.email).lower(),
    )
    db.add(profile)
    await db.commit()
    await db.refresh(profile)
    return profile


async def update_assignee_profile(
    db: AsyncSession,
    user: User,
    profile_id: uuid.UUID,
    payload: AssigneeProfileUpdate,
) -> AssigneeProfile:
    profile = await _get_profile(db, user, profile_id)
    if payload.name is not None:
        profile.name = payload.name.strip()
    if payload.email is not None:
        profile.email = str(payload.email).lower()
    await db.commit()
    await db.refresh(profile)
    return profile


async def delete_assignee_profile(
    db: AsyncSession,
    user: User,
    profile_id: uuid.UUID,
) -> None:
    profile = await _get_profile(db, user, profile_id)
    await db.delete(profile)
    await db.commit()


async def get_assignee_profile(
    db: AsyncSession,
    user: User,
    profile_id: uuid.UUID,
) -> AssigneeProfile:
    return await _get_profile(db, user, profile_id)


async def connect_gmail_token(
    db: AsyncSession,
    user: User,
    profile_id: uuid.UUID,
    refresh_token_enc: str,
) -> AssigneeProfile:
    profile = await _get_profile(db, user, profile_id)
    profile.gmail_refresh_token_enc = refresh_token_enc
    profile.gmail_connected = True
    await db.commit()
    await db.refresh(profile)
    return profile


async def _get_profile(
    db: AsyncSession,
    user: User,
    profile_id: uuid.UUID,
) -> AssigneeProfile:
    profile = await db.get(AssigneeProfile, profile_id)
    if profile is None or profile.user_id != user.id:
        raise AssigneeNotFoundError
    return profile
