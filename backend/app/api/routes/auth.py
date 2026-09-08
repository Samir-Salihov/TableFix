from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_current_user, get_current_user_for_refresh, get_db
from app.core.security import create_access_token
from app.models.system_log import LogLevel, LogType
from app.models.user import ApprovalStatus, User
from app.schemas.common import ApiResponse
from app.schemas.user import (
    AuthLoginData,
    RegisterPendingData,
    UserLogin,
    UserRead,
    UserRegister,
)
from app.services.auth_service import (
    authenticate_user,
    get_user_by_email,
    normalize_email,
    record_login,
    register_user,
)
from app.services.exceptions import (
    EmailAlreadyApprovedError,
    EmailBlockedError,
    EmailPendingApprovalError,
    InvalidCredentialsError,
    UserBlockedError,
    UserPendingApprovalError,
)
from app.services.system_log_service import log_event

router = APIRouter(prefix="/auth", tags=["auth"])


def _create_token_for_user(user: User) -> str:
    return create_access_token(subject=str(user.id))


@router.post("/register", response_model=ApiResponse[RegisterPendingData], status_code=201)
async def register(
    body: UserRegister,
    db: Annotated[AsyncSession, Depends(get_db)],
) -> ApiResponse[RegisterPendingData]:
    try:
        user = await register_user(db, body.email, body.password, body.name)
    except EmailPendingApprovalError:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail={
                "detail": "Registration is already pending admin approval",
                "code": "EMAIL_PENDING_APPROVAL",
            },
        ) from None
    except EmailAlreadyApprovedError:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail={
                "detail": "Admin has approved this email — please sign in",
                "code": "EMAIL_ALREADY_APPROVED",
            },
        ) from None
    except EmailBlockedError:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail={
                "detail": "This email is blocked and cannot register",
                "code": "EMAIL_BLOCKED",
            },
        ) from None

    await log_event(
        db,
        LogType.AUTH,
        LogLevel.INFO,
        f"User registration pending approval: {user.email}",
        user_id=user.id,
        metadata={"email": user.email},
    )

    return ApiResponse(
        data=RegisterPendingData(
            user=UserRead.model_validate(user),
            message="Registration pending admin approval",
        )
    )


@router.get("/registration-status", response_model=ApiResponse[dict[str, str]])
async def registration_status(
    email: str,
    db: Annotated[AsyncSession, Depends(get_db)],
) -> ApiResponse[dict[str, str]]:
    user = await get_user_by_email(db, email)
    if user is None:
        return ApiResponse(data={"status": "not_found"})

    return ApiResponse(data={"status": user.approval_status.value})


@router.post("/login", response_model=ApiResponse[AuthLoginData])
async def login(
    body: UserLogin,
    db: Annotated[AsyncSession, Depends(get_db)],
) -> ApiResponse[AuthLoginData]:
    try:
        user = await authenticate_user(db, body.email, body.password)
    except InvalidCredentialsError:
        await log_event(
            db,
            LogType.AUTH,
            LogLevel.WARNING,
            f"Failed login attempt: {normalize_email(body.email)}",
            metadata={"email": normalize_email(body.email)},
        )
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail={"detail": "Invalid email or password", "code": "INVALID_CREDENTIALS"},
        ) from None
    except UserPendingApprovalError:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail={
                "detail": "Account is pending admin approval",
                "code": "USER_PENDING_APPROVAL",
            },
        ) from None
    except UserBlockedError:
        await log_event(
            db,
            LogType.AUTH,
            LogLevel.WARNING,
            f"Blocked user login attempt: {normalize_email(body.email)}",
            metadata={"email": normalize_email(body.email)},
        )
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail={"detail": "User account is blocked", "code": "USER_BLOCKED"},
        ) from None

    await record_login(db, user)
    await log_event(
        db,
        LogType.AUTH,
        LogLevel.INFO,
        f"User logged in: {user.email}",
        user_id=user.id,
        metadata={"email": user.email},
    )

    return ApiResponse(
        data=AuthLoginData(access_token=_create_token_for_user(user))
    )


@router.post("/refresh", response_model=ApiResponse[AuthLoginData])
async def refresh(
    current_user: Annotated[User, Depends(get_current_user_for_refresh)],
) -> ApiResponse[AuthLoginData]:
    if current_user.approval_status != ApprovalStatus.APPROVED:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail={"detail": "User account is not approved", "code": "USER_NOT_APPROVED"},
        )
    return ApiResponse(
        data=AuthLoginData(access_token=_create_token_for_user(current_user))
    )


@router.get("/me", response_model=ApiResponse[UserRead])
async def me(
    current_user: Annotated[User, Depends(get_current_user)],
) -> ApiResponse[UserRead]:
    return ApiResponse(data=UserRead.model_validate(current_user))
