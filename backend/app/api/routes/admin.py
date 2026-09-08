import uuid
from datetime import date
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_current_admin, get_db
from app.models.system_log import LogType
from app.models.user import ApprovalStatus, User
from app.schemas.admin import (
    AdminBlockUpdate,
    AdminRoleUpdate,
    AdminUserListData,
    AdminUserListMeta,
    AdminUserListResponse,
    AdminUserPasswordRead,
    AdminUserRead,
    GlobalAnalytics,
    SystemLogListData,
    SystemLogListMeta,
    SystemLogListResponse,
    SystemLogRead,
    ValidationSettingsRead,
    ValidationSettingsUpdate,
)
from app.schemas.common import ApiResponse
from app.services.admin_exceptions import AdminSelfActionError, UserNotFoundError
from app.services.admin_service import (
    approve_user,
    get_global_analytics,
    get_pending_users_count,
    get_user_registration_password,
    list_users,
    reject_user,
    update_user_block,
    update_user_role,
)
from app.services.settings_service import get_validation_settings, update_validation_settings
from app.services.system_log_service import list_logs

router = APIRouter(prefix="/admin", tags=["admin"])


@router.get("/users/pending-count", response_model=ApiResponse[dict[str, int]])
async def pending_users_count_route(
    db: Annotated[AsyncSession, Depends(get_db)],
    _: Annotated[User, Depends(get_current_admin)],
) -> ApiResponse[dict[str, int]]:
    count = await get_pending_users_count(db)
    return ApiResponse(data={"count": count})


@router.get("/users", response_model=AdminUserListResponse)
async def list_users_route(
    db: Annotated[AsyncSession, Depends(get_db)],
    _: Annotated[User, Depends(get_current_admin)],
    search: str | None = None,
    status: ApprovalStatus | None = None,
    page: int = Query(default=1, ge=1),
    per_page: int = Query(default=20, ge=1, le=100),
) -> AdminUserListResponse:
    items, total = await list_users(
        db, search=search, status=status, page=page, per_page=per_page
    )
    return AdminUserListResponse(
        data=AdminUserListData(items=items),
        meta=AdminUserListMeta(total=total, page=page, per_page=per_page),
    )


@router.put("/users/{user_id}/role", response_model=ApiResponse[AdminUserRead])
async def update_user_role_route(
    user_id: uuid.UUID,
    body: AdminRoleUpdate,
    db: Annotated[AsyncSession, Depends(get_db)],
    current_admin: Annotated[User, Depends(get_current_admin)],
) -> ApiResponse[AdminUserRead]:
    try:
        user = await update_user_role(db, current_admin, user_id, body.role)
    except UserNotFoundError:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={"detail": "User not found", "code": "USER_NOT_FOUND"},
        ) from None
    except AdminSelfActionError:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail={"detail": "Cannot change your own role", "code": "ADMIN_SELF_ACTION"},
        ) from None

    return ApiResponse(data=user)


@router.put("/users/{user_id}/block", response_model=ApiResponse[AdminUserRead])
async def update_user_block_route(
    user_id: uuid.UUID,
    body: AdminBlockUpdate,
    db: Annotated[AsyncSession, Depends(get_db)],
    current_admin: Annotated[User, Depends(get_current_admin)],
) -> ApiResponse[AdminUserRead]:
    try:
        user = await update_user_block(db, current_admin, user_id, body.is_blocked)
    except UserNotFoundError:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={"detail": "User not found", "code": "USER_NOT_FOUND"},
        ) from None
    except AdminSelfActionError:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail={"detail": "Cannot block yourself", "code": "ADMIN_SELF_ACTION"},
        ) from None

    return ApiResponse(data=user)


@router.put("/users/{user_id}/approve", response_model=ApiResponse[AdminUserRead])
async def approve_user_route(
    user_id: uuid.UUID,
    db: Annotated[AsyncSession, Depends(get_db)],
    current_admin: Annotated[User, Depends(get_current_admin)],
) -> ApiResponse[AdminUserRead]:
    try:
        user = await approve_user(db, current_admin, user_id)
    except UserNotFoundError:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={"detail": "User not found", "code": "USER_NOT_FOUND"},
        ) from None
    return ApiResponse(data=user)


@router.put("/users/{user_id}/reject", response_model=ApiResponse[AdminUserRead])
async def reject_user_route(
    user_id: uuid.UUID,
    db: Annotated[AsyncSession, Depends(get_db)],
    current_admin: Annotated[User, Depends(get_current_admin)],
) -> ApiResponse[AdminUserRead]:
    try:
        user = await reject_user(db, current_admin, user_id)
    except UserNotFoundError:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={"detail": "User not found", "code": "USER_NOT_FOUND"},
        ) from None
    except AdminSelfActionError:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail={"detail": "Cannot reject yourself", "code": "ADMIN_SELF_ACTION"},
        ) from None
    return ApiResponse(data=user)


@router.get("/users/{user_id}/password", response_model=ApiResponse[AdminUserPasswordRead])
async def get_user_password_route(
    user_id: uuid.UUID,
    db: Annotated[AsyncSession, Depends(get_db)],
    _: Annotated[User, Depends(get_current_admin)],
) -> ApiResponse[AdminUserPasswordRead]:
    try:
        password = await get_user_registration_password(db, user_id)
    except UserNotFoundError:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={"detail": "Password not available", "code": "PASSWORD_NOT_FOUND"},
        ) from None
    return ApiResponse(data=AdminUserPasswordRead(password=password))


@router.get("/analytics", response_model=ApiResponse[GlobalAnalytics])
async def get_global_analytics_route(
    db: Annotated[AsyncSession, Depends(get_db)],
    _: Annotated[User, Depends(get_current_admin)],
    days: int = Query(default=30, ge=1, le=365),
) -> ApiResponse[GlobalAnalytics]:
    analytics = await get_global_analytics(db, days=days)
    return ApiResponse(data=analytics)


@router.get("/logs", response_model=SystemLogListResponse)
async def list_logs_route(
    db: Annotated[AsyncSession, Depends(get_db)],
    _: Annotated[User, Depends(get_current_admin)],
    log_type: LogType | None = None,
    date_from: date | None = None,
    date_to: date | None = None,
    page: int = Query(default=1, ge=1),
    per_page: int = Query(default=50, ge=1, le=100),
) -> SystemLogListResponse:
    logs, total = await list_logs(
        db,
        log_type=log_type,
        date_from=date_from,
        date_to=date_to,
        page=page,
        per_page=per_page,
    )
    items = [
        SystemLogRead(
            id=log.id,
            log_type=log.log_type,
            level=log.level,
            message=log.message,
            user_id=log.user_id,
            metadata=log.metadata_,
            created_at=log.created_at,
        )
        for log in logs
    ]
    return SystemLogListResponse(
        data=SystemLogListData(items=items),
        meta=SystemLogListMeta(total=total, page=page, per_page=per_page),
    )


@router.get("/settings", response_model=ApiResponse[ValidationSettingsRead])
async def get_settings_route(
    db: Annotated[AsyncSession, Depends(get_db)],
    _: Annotated[User, Depends(get_current_admin)],
) -> ApiResponse[ValidationSettingsRead]:
    settings = await get_validation_settings(db)
    return ApiResponse(
        data=ValidationSettingsRead(
            smtp_enabled=settings.smtp_enabled,
            junk_words=settings.junk_words,
            updated_at=settings.updated_at,
        )
    )


@router.put("/settings", response_model=ApiResponse[ValidationSettingsRead])
async def update_settings_route(
    body: ValidationSettingsUpdate,
    db: Annotated[AsyncSession, Depends(get_db)],
    current_admin: Annotated[User, Depends(get_current_admin)],
) -> ApiResponse[ValidationSettingsRead]:
    settings = await update_validation_settings(db, current_admin, body)
    return ApiResponse(
        data=ValidationSettingsRead(
            smtp_enabled=settings.smtp_enabled,
            junk_words=settings.junk_words,
            updated_at=settings.updated_at,
        )
    )
