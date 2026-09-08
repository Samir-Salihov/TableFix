import uuid
from pathlib import Path

from fastapi import UploadFile
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import settings
from app.models.user import User
from app.schemas.user import UserUpdate
from app.services.user_exceptions import AvatarNotFoundError, InvalidAvatarError

AVATAR_URL_PATH = "/api/v1/users/me/avatar"
ALLOWED_AVATAR_CONTENT_TYPES = {
    "image/jpeg",
    "image/png",
    "image/webp",
}
AVATAR_EXTENSIONS = (".jpg", ".jpeg", ".png", ".webp")
MAX_AVATAR_BYTES = 2 * 1024 * 1024
CONTENT_TYPE_TO_EXT = {
    "image/jpeg": ".jpg",
    "image/png": ".png",
    "image/webp": ".webp",
}


def avatar_public_path(user_id: uuid.UUID) -> str:
    return f"/api/v1/users/{user_id}/avatar"


def is_uploaded_avatar_url(avatar_url: str | None, user_id: uuid.UUID) -> bool:
    if not avatar_url:
        return False
    return avatar_url == avatar_public_path(user_id) or avatar_url == AVATAR_URL_PATH


def _avatar_dir() -> Path:
    root = Path(settings.UPLOAD_DIR) / "avatars"
    root.mkdir(parents=True, exist_ok=True)
    return root


def delete_user_avatar_files(user_id: uuid.UUID) -> None:
    avatar_dir = _avatar_dir()
    for ext in AVATAR_EXTENSIONS:
        path = avatar_dir / f"{user_id}{ext}"
        if path.exists():
            path.unlink()


def get_user_avatar_file_path(user: User) -> Path:
    return get_avatar_file_path_by_user_id(user.id)


def get_avatar_file_path_by_user_id(user_id: uuid.UUID) -> Path:
    avatar_dir = _avatar_dir()
    for ext in AVATAR_EXTENSIONS:
        path = avatar_dir / f"{user_id}{ext}"
        if path.exists():
            return path

    raise AvatarNotFoundError("Avatar file missing")


async def save_user_avatar(
    db: AsyncSession,
    user: User,
    file: UploadFile,
) -> User:
    if not file.content_type or file.content_type not in ALLOWED_AVATAR_CONTENT_TYPES:
        raise InvalidAvatarError("Only JPEG, PNG, and WebP images are allowed")

    content = await file.read()
    if len(content) > MAX_AVATAR_BYTES:
        raise InvalidAvatarError("Avatar exceeds 2MB limit")

    ext = CONTENT_TYPE_TO_EXT[file.content_type]
    delete_user_avatar_files(user.id)
    file_path = _avatar_dir() / f"{user.id}{ext}"
    file_path.write_bytes(content)

    user.avatar_url = avatar_public_path(user.id)
    await db.commit()
    await db.refresh(user)
    return user


async def update_user_profile(
    db: AsyncSession,
    user: User,
    data: UserUpdate,
) -> User:
    if data.name is not None:
        user.name = data.name
    if data.avatar_url is not None:
        next_avatar_url = data.avatar_url or None
        if not is_uploaded_avatar_url(next_avatar_url, user.id):
            delete_user_avatar_files(user.id)
        user.avatar_url = next_avatar_url
    if data.locale is not None:
        user.locale = data.locale
    if data.accent_color is not None:
        user.accent_color = data.accent_color
    if data.onboarding_completed is not None:
        user.onboarding_completed = data.onboarding_completed

    await db.commit()
    await db.refresh(user)
    return user
