from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_current_user, get_current_user_for_refresh, get_db
from app.core.security import create_access_token
from app.models.system_log import LogLevel, LogType
from app.models.user import User
from app.schemas.common import ApiResponse
from app.schemas.user import (
    AuthLoginData,
    AuthRegisterData,
    UserLogin,
    UserRead,
    UserRegister,
)
from app.services.auth_service import authenticate_user, record_login, register_user
from app.services.exceptions import (
    InvalidCredentialsError,
    UserAlreadyExistsError,
    UserBlockedError,
)
from app.services.system_log_service import log_event

router = APIRouter(prefix="/auth", tags=["auth"])


def _create_token_for_user(user: User) -> str:
    return create_access_token(subject=str(user.id))


@router.post("/register", response_model=ApiResponse[AuthRegisterData])
async def register(
    body: UserRegister,
    db: Annotated[AsyncSession, Depends(get_db)],
) -> ApiResponse[AuthRegisterData]:
    try:
        user = await register_user(db, body.email, body.password)
    except UserAlreadyExistsError:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail={
                "detail": "Email is already registered",
                "code": "EMAIL_ALREADY_REGISTERED",
            },
        ) from None

    await log_event(
        db,
        LogType.AUTH,
        LogLevel.INFO,
        f"User registered: {user.email}",
        user_id=user.id,
        metadata={"email": user.email},
    )

    return ApiResponse(
        data=AuthRegisterData(
            user=UserRead.model_validate(user),
            access_token=_create_token_for_user(user),
        )
    )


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
            f"Failed login attempt: {body.email}",
            metadata={"email": body.email},
        )
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail={"detail": "Invalid email or password", "code": "INVALID_CREDENTIALS"},
        ) from None
    except UserBlockedError:
        await log_event(
            db,
            LogType.AUTH,
            LogLevel.WARNING,
            f"Blocked user login attempt: {body.email}",
            metadata={"email": body.email},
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
    return ApiResponse(
        data=AuthLoginData(access_token=_create_token_for_user(current_user))
    )


@router.get("/me", response_model=ApiResponse[UserRead])
async def me(
    current_user: Annotated[User, Depends(get_current_user)],
) -> ApiResponse[UserRead]:
    return ApiResponse(data=UserRead.model_validate(current_user))
