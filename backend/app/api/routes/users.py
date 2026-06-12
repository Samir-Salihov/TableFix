from typing import Annotated

from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_current_user, get_db
from app.models.user import User
from app.schemas.common import ApiResponse
from app.schemas.user import UserRead, UserUpdate
from app.services.user_service import update_user_profile

router = APIRouter(prefix="/users", tags=["users"])


@router.put("/me", response_model=ApiResponse[UserRead])
async def update_me(
    body: UserUpdate,
    db: Annotated[AsyncSession, Depends(get_db)],
    current_user: Annotated[User, Depends(get_current_user)],
) -> ApiResponse[UserRead]:
    user = await update_user_profile(db, current_user, body)
    return ApiResponse(data=UserRead.model_validate(user))
