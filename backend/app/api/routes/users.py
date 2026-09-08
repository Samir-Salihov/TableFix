import uuid
from typing import Annotated

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile, status
from fastapi.responses import FileResponse
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_current_user, get_db
from app.models.user import User
from app.schemas.common import ApiResponse
from app.schemas.user import UserRead, UserUpdate
from app.services.user_exceptions import AvatarNotFoundError, InvalidAvatarError
from app.services.user_service import (
    get_avatar_file_path_by_user_id,
    get_user_avatar_file_path,
    save_user_avatar,
    update_user_profile,
)

router = APIRouter(prefix="/users", tags=["users"])


@router.put("/me", response_model=ApiResponse[UserRead])
async def update_me(
    body: UserUpdate,
    db: Annotated[AsyncSession, Depends(get_db)],
    current_user: Annotated[User, Depends(get_current_user)],
) -> ApiResponse[UserRead]:
    user = await update_user_profile(db, current_user, body)
    return ApiResponse(data=UserRead.model_validate(user))


@router.post("/me/avatar", response_model=ApiResponse[UserRead])
async def upload_avatar(
    file: Annotated[UploadFile, File(...)],
    db: Annotated[AsyncSession, Depends(get_db)],
    current_user: Annotated[User, Depends(get_current_user)],
) -> ApiResponse[UserRead]:
    try:
        user = await save_user_avatar(db, current_user, file)
    except InvalidAvatarError as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail={"detail": str(exc), "code": "INVALID_AVATAR"},
        ) from None

    return ApiResponse(data=UserRead.model_validate(user))


@router.get("/me/avatar")
async def get_my_avatar(
    current_user: Annotated[User, Depends(get_current_user)],
) -> FileResponse:
    try:
        file_path = get_user_avatar_file_path(current_user)
    except AvatarNotFoundError as exc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={"detail": str(exc), "code": "AVATAR_NOT_FOUND"},
        ) from None

    return FileResponse(file_path)


@router.get("/{user_id}/avatar")
async def get_user_avatar(user_id: uuid.UUID) -> FileResponse:
    try:
        file_path = get_avatar_file_path_by_user_id(user_id)
    except AvatarNotFoundError as exc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={"detail": str(exc), "code": "AVATAR_NOT_FOUND"},
        ) from None

    return FileResponse(file_path)
