import uuid
from datetime import UTC, date, datetime, timedelta

from sqlalchemy import func, or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.task import Task, TaskStatus
from app.models.user import User, UserRole
from app.schemas.admin import AdminUserRead, DailyStat, GlobalAnalytics
from app.services.admin_exceptions import AdminSelfActionError, UserNotFoundError


async def _build_admin_user_read(
    db: AsyncSession,
    user: User,
    task_count: int | None = None,
) -> AdminUserRead:
    if task_count is None:
        count_result = await db.execute(
            select(func.count(Task.id)).where(Task.user_id == user.id)
        )
        task_count = int(count_result.scalar_one())

    return AdminUserRead(
        id=user.id,
        email=user.email,
        name=user.name,
        role=user.role,
        is_blocked=user.is_blocked,
        created_at=user.created_at,
        last_login_at=user.last_login_at,
        task_count=task_count,
    )


async def list_users(
    db: AsyncSession,
    search: str | None = None,
    page: int = 1,
    per_page: int = 20,
) -> tuple[list[AdminUserRead], int]:
    task_count_subq = (
        select(Task.user_id, func.count(Task.id).label("task_count"))
        .group_by(Task.user_id)
        .subquery()
    )

    base_query = (
        select(User, func.coalesce(task_count_subq.c.task_count, 0).label("task_count"))
        .outerjoin(task_count_subq, User.id == task_count_subq.c.user_id)
    )
    count_query = select(func.count(User.id))

    if search:
        pattern = f"%{search.strip()}%"
        filter_clause = or_(User.email.ilike(pattern), User.name.ilike(pattern))
        base_query = base_query.where(filter_clause)
        count_query = count_query.where(filter_clause)

    total_result = await db.execute(count_query)
    total = total_result.scalar_one()

    offset = (page - 1) * per_page
    result = await db.execute(
        base_query.order_by(User.created_at.desc()).offset(offset).limit(per_page)
    )

    items = [
        await _build_admin_user_read(db, user, int(task_count))
        for user, task_count in result.all()
    ]
    return items, total


async def update_user_role(
    db: AsyncSession,
    actor: User,
    user_id: uuid.UUID,
    role: UserRole,
) -> AdminUserRead:
    if actor.id == user_id and role != UserRole.ADMIN:
        raise AdminSelfActionError

    user = await db.get(User, user_id)
    if user is None:
        raise UserNotFoundError

    user.role = role
    await db.commit()
    await db.refresh(user)
    return await _build_admin_user_read(db, user)


async def update_user_block(
    db: AsyncSession,
    actor: User,
    user_id: uuid.UUID,
    is_blocked: bool,
) -> AdminUserRead:
    if actor.id == user_id and is_blocked:
        raise AdminSelfActionError

    user = await db.get(User, user_id)
    if user is None:
        raise UserNotFoundError

    user.is_blocked = is_blocked
    await db.commit()
    await db.refresh(user)
    return await _build_admin_user_read(db, user)


async def get_global_analytics(db: AsyncSession, days: int = 30) -> GlobalAnalytics:
    completed_filter = Task.status == TaskStatus.COMPLETED

    totals_result = await db.execute(
        select(
            func.count(Task.id),
            func.coalesce(func.sum(Task.valid_count), 0),
            func.coalesce(func.sum(Task.removed_count), 0),
            func.coalesce(func.sum(Task.total_rows), 0),
        ).where(completed_filter)
    )
    total_tables, total_valid, total_removed, total_rows = totals_result.one()

    junk_rate = 0.0
    if total_rows and total_rows > 0:
        junk_rate = round((total_removed / total_rows) * 100, 2)

    since = datetime.now(UTC) - timedelta(days=days)
    daily_result = await db.execute(
        select(
            func.date(Task.completed_at).label("day"),
            func.count(Task.id),
            func.coalesce(func.sum(Task.valid_count), 0),
            func.coalesce(func.sum(Task.removed_count), 0),
        )
        .where(completed_filter, Task.completed_at >= since)
        .group_by(func.date(Task.completed_at))
        .order_by(func.date(Task.completed_at))
    )

    daily_stats = [
        DailyStat(
            date=row.day,
            tables_processed=int(row[1]),
            leads_cleaned=int(row[2]),
            removed_count=int(row[3]),
        )
        for row in daily_result.all()
        if row.day is not None
    ]

    return GlobalAnalytics(
        total_tables=int(total_tables),
        total_leads_cleaned=int(total_valid),
        junk_rate_percent=junk_rate,
        daily_stats=daily_stats,
    )
