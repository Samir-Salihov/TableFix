import time
import uuid
from dataclasses import dataclass

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import Session

from app.models.admin_settings import DEFAULT_SETTINGS_ID, AdminSettings
from app.models.user import User
from app.schemas.admin import ValidationSettingsUpdate

DEFAULT_JUNK_WORDS = [
    "test",
    "new",
    "example",
    "sample",
    "demo",
    "temp",
    "fake",
    "none",
    "null",
    "admin",
    "info",
    "noreply",
    "no-reply",
]

_cache: dict[str, tuple[float, object]] = {}
_CACHE_TTL_SEC = 60.0


@dataclass
class CachedValidationSettings:
    smtp_enabled: bool
    junk_words: frozenset[str]


def _get_cached(key: str) -> CachedValidationSettings | None:
    entry = _cache.get(key)
    if entry is None:
        return None
    expires_at, value = entry
    if time.monotonic() > expires_at:
        _cache.pop(key, None)
        return None
    return value  # type: ignore[return-value]


def _set_cached(key: str, value: CachedValidationSettings) -> None:
    _cache[key] = (time.monotonic() + _CACHE_TTL_SEC, value)


def _invalidate_cache() -> None:
    _cache.clear()


async def get_validation_settings(db: AsyncSession) -> AdminSettings:
    settings = await db.get(AdminSettings, DEFAULT_SETTINGS_ID)
    if settings is None:
        settings = AdminSettings(
            id=DEFAULT_SETTINGS_ID,
            smtp_enabled=True,
            junk_words=DEFAULT_JUNK_WORDS,
        )
        db.add(settings)
        await db.commit()
        await db.refresh(settings)
    return settings


async def update_validation_settings(
    db: AsyncSession,
    admin: User,
    data: ValidationSettingsUpdate,
) -> AdminSettings:
    settings = await get_validation_settings(db)
    settings.smtp_enabled = data.smtp_enabled
    settings.junk_words = [word.lower().strip() for word in data.junk_words if word.strip()]
    settings.updated_by = admin.id
    await db.commit()
    await db.refresh(settings)
    _invalidate_cache()
    return settings


def _load_settings_sync(db: Session) -> AdminSettings:
    settings = db.get(AdminSettings, DEFAULT_SETTINGS_ID)
    if settings is None:
        settings = AdminSettings(
            id=DEFAULT_SETTINGS_ID,
            smtp_enabled=True,
            junk_words=DEFAULT_JUNK_WORDS,
        )
        db.add(settings)
        db.commit()
        db.refresh(settings)
    return settings


def get_cached_validation_settings_sync(db: Session) -> CachedValidationSettings:
    cached = _get_cached("validation")
    if cached is not None:
        return cached

    settings = _load_settings_sync(db)
    value = CachedValidationSettings(
        smtp_enabled=settings.smtp_enabled,
        junk_words=frozenset(word.lower() for word in settings.junk_words),
    )
    _set_cached("validation", value)
    return value
