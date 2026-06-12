import uuid
from datetime import date, datetime

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import Session

from app.models.system_log import LogLevel, LogType, SystemLog


async def log_event(
    db: AsyncSession,
    log_type: LogType,
    level: LogLevel,
    message: str,
    user_id: uuid.UUID | None = None,
    metadata: dict | None = None,
) -> SystemLog:
    entry = SystemLog(
        log_type=log_type,
        level=level,
        message=message,
        user_id=user_id,
        metadata_=metadata,
    )
    db.add(entry)
    await db.commit()
    await db.refresh(entry)
    return entry


def log_event_sync(
    db: Session,
    log_type: LogType,
    level: LogLevel,
    message: str,
    user_id: uuid.UUID | None = None,
    metadata: dict | None = None,
) -> SystemLog:
    entry = SystemLog(
        log_type=log_type,
        level=level,
        message=message,
        user_id=user_id,
        metadata_=metadata,
    )
    db.add(entry)
    db.commit()
    return entry


async def list_logs(
    db: AsyncSession,
    log_type: LogType | None = None,
    date_from: date | None = None,
    date_to: date | None = None,
    page: int = 1,
    per_page: int = 50,
) -> tuple[list[SystemLog], int]:
    query = select(SystemLog)
    count_query = select(func.count(SystemLog.id))

    if log_type is not None:
        query = query.where(SystemLog.log_type == log_type)
        count_query = count_query.where(SystemLog.log_type == log_type)

    if date_from is not None:
        start = datetime.combine(date_from, datetime.min.time())
        query = query.where(SystemLog.created_at >= start)
        count_query = count_query.where(SystemLog.created_at >= start)

    if date_to is not None:
        end = datetime.combine(date_to, datetime.max.time())
        query = query.where(SystemLog.created_at <= end)
        count_query = count_query.where(SystemLog.created_at <= end)

    total_result = await db.execute(count_query)
    total = total_result.scalar_one()

    offset = (page - 1) * per_page
    result = await db.execute(
        query.order_by(SystemLog.created_at.desc()).offset(offset).limit(per_page)
    )
    return list(result.scalars().all()), total
