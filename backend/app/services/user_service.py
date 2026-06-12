from sqlalchemy.ext.asyncio import AsyncSession

from app.models.user import User
from app.schemas.user import UserUpdate


async def update_user_profile(
    db: AsyncSession,
    user: User,
    data: UserUpdate,
) -> User:
    if data.name is not None:
        user.name = data.name
    if data.avatar_url is not None:
        user.avatar_url = data.avatar_url or None
    if data.locale is not None:
        user.locale = data.locale
    if data.accent_color is not None:
        user.accent_color = data.accent_color

    await db.commit()
    await db.refresh(user)
    return user
