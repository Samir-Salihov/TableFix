import uuid
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_current_user, get_db
from app.models.user import User
from app.schemas.common import ApiResponse
from app.schemas.template import (
    TemplateCreate,
    TemplateListData,
    TemplateListMeta,
    TemplateListResponse,
    TemplateRead,
    TemplateUpdate,
)
from app.services.template_exceptions import TemplateAccessDeniedError, TemplateNotFoundError
from app.services.template_service import (
    create_template,
    delete_template,
    get_template_by_id,
    list_templates,
    update_template,
)

router = APIRouter(prefix="/templates", tags=["templates"])


@router.get("", response_model=TemplateListResponse)
async def list_templates_route(
    db: Annotated[AsyncSession, Depends(get_db)],
    current_user: Annotated[User, Depends(get_current_user)],
) -> TemplateListResponse:
    templates = await list_templates(db, current_user)
    items = [TemplateRead.model_validate(t) for t in templates]
    return TemplateListResponse(
        data=TemplateListData(items=items),
        meta=TemplateListMeta(total=len(items)),
    )


@router.post("", response_model=ApiResponse[TemplateRead])
async def create_template_route(
    body: TemplateCreate,
    db: Annotated[AsyncSession, Depends(get_db)],
    current_user: Annotated[User, Depends(get_current_user)],
) -> ApiResponse[TemplateRead]:
    try:
        template = await create_template(db, current_user, body)
    except TemplateAccessDeniedError:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail={"detail": "Access denied", "code": "TEMPLATE_ACCESS_DENIED"},
        ) from None

    return ApiResponse(data=TemplateRead.model_validate(template))


@router.put("/{template_id}", response_model=ApiResponse[TemplateRead])
async def update_template_route(
    template_id: uuid.UUID,
    body: TemplateUpdate,
    db: Annotated[AsyncSession, Depends(get_db)],
    current_user: Annotated[User, Depends(get_current_user)],
) -> ApiResponse[TemplateRead]:
    try:
        template = await update_template(db, current_user, template_id, body)
    except TemplateNotFoundError:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={"detail": "Template not found", "code": "TEMPLATE_NOT_FOUND"},
        ) from None
    except TemplateAccessDeniedError:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail={"detail": "Access denied", "code": "TEMPLATE_ACCESS_DENIED"},
        ) from None

    return ApiResponse(data=TemplateRead.model_validate(template))


@router.delete("/{template_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_template_route(
    template_id: uuid.UUID,
    db: Annotated[AsyncSession, Depends(get_db)],
    current_user: Annotated[User, Depends(get_current_user)],
) -> None:
    try:
        await delete_template(db, current_user, template_id)
    except TemplateNotFoundError:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={"detail": "Template not found", "code": "TEMPLATE_NOT_FOUND"},
        ) from None
    except TemplateAccessDeniedError:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail={"detail": "Access denied", "code": "TEMPLATE_ACCESS_DENIED"},
        ) from None
