import uuid

from sqlalchemy import or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.filter_template import FilterTemplate
from app.models.user import User, UserRole
from app.schemas.template import FilterConfig, TemplateCreate, TemplateUpdate
from app.services.template_exceptions import TemplateAccessDeniedError, TemplateNotFoundError


async def list_templates(db: AsyncSession, user: User) -> list[FilterTemplate]:
    result = await db.execute(
        select(FilterTemplate)
        .where(
            or_(
                FilterTemplate.user_id == user.id,
                FilterTemplate.is_global.is_(True),
            )
        )
        .order_by(FilterTemplate.created_at.desc())
    )
    return list(result.scalars().all())


async def get_template_by_id(
    db: AsyncSession,
    user: User,
    template_id: uuid.UUID,
) -> FilterTemplate:
    template = await db.get(FilterTemplate, template_id)
    if template is None:
        raise TemplateNotFoundError

    if template.user_id != user.id and not template.is_global:
        raise TemplateAccessDeniedError

    return template


async def get_template_for_task(
    db: AsyncSession,
    template_id: uuid.UUID,
    user: User,
) -> FilterTemplate:
    return await get_template_by_id(db, user, template_id)


def _ensure_can_modify(template: FilterTemplate, user: User) -> None:
    if template.is_global:
        if user.role != UserRole.ADMIN:
            raise TemplateAccessDeniedError
        return
    if template.user_id != user.id:
        raise TemplateAccessDeniedError


async def create_template(
    db: AsyncSession,
    user: User,
    data: TemplateCreate,
) -> FilterTemplate:
    if data.is_global and user.role != UserRole.ADMIN:
        raise TemplateAccessDeniedError

    template = FilterTemplate(
        user_id=None if data.is_global else user.id,
        name=data.name,
        description=data.description,
        config=data.config.model_dump(),
        is_global=data.is_global,
    )
    db.add(template)
    await db.commit()
    await db.refresh(template)
    return template


async def update_template(
    db: AsyncSession,
    user: User,
    template_id: uuid.UUID,
    data: TemplateUpdate,
) -> FilterTemplate:
    template = await get_template_by_id(db, user, template_id)
    _ensure_can_modify(template, user)

    if data.is_global is not None and data.is_global and user.role != UserRole.ADMIN:
        raise TemplateAccessDeniedError

    if data.name is not None:
        template.name = data.name
    if data.description is not None:
        template.description = data.description
    if data.config is not None:
        template.config = data.config.model_dump()
    if data.is_global is not None:
        template.is_global = data.is_global
        if data.is_global:
            template.user_id = None
        elif template.user_id is None:
            template.user_id = user.id

    await db.commit()
    await db.refresh(template)
    return template


async def delete_template(
    db: AsyncSession,
    user: User,
    template_id: uuid.UUID,
) -> None:
    template = await get_template_by_id(db, user, template_id)
    _ensure_can_modify(template, user)
    await db.delete(template)
    await db.commit()


def get_filter_config_from_template(template: FilterTemplate | None) -> FilterConfig:
    if template is None:
        return FilterConfig()
    return FilterConfig.model_validate(template.config)


def load_filter_config_for_task_sync(db, task) -> FilterConfig:
    if task.filter_template_id is None:
        return FilterConfig()

    template = db.get(FilterTemplate, task.filter_template_id)
    return get_filter_config_from_template(template)
