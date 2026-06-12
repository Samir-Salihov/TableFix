import uuid
from typing import Annotated

from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile, status
from fastapi.responses import FileResponse
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_current_user, get_db
from app.models.user import User
from app.schemas.analytics import TaskAnalytics
from app.schemas.common import ApiResponse
from app.schemas.task import TaskDistributeRequest, TaskListData, TaskListMeta, TaskListResponse, TaskRead
from app.services.analytics_service import get_task_analytics
from app.services.table_processor import TableFormatError, distribute_leads
from app.services.task_exceptions import (
    InvalidFileError,
    TaskAccessDeniedError,
    TaskAlreadyDistributedError,
    TaskNotFoundError,
    TaskNotReadyError,
)
from app.services.task_service import (
    create_task_from_upload,
    ensure_task_ready_for_download,
    ensure_task_ready_for_distribute,
    get_task_by_id,
    get_user_tasks,
)
from app.workers.tasks import process_table_task

router = APIRouter(prefix="/tasks", tags=["tasks"])


@router.post("/upload", response_model=ApiResponse[TaskRead])
async def upload_task(
    file: Annotated[UploadFile, File(...)],
    db: Annotated[AsyncSession, Depends(get_db)],
    current_user: Annotated[User, Depends(get_current_user)],
    template_id: Annotated[uuid.UUID | None, Form()] = None,
) -> ApiResponse[TaskRead]:
    try:
        task = await create_task_from_upload(db, current_user, file, template_id)
    except InvalidFileError as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail={"detail": str(exc), "code": "INVALID_FILE_FORMAT"},
        ) from None

    process_table_task.delay(str(task.id))
    return ApiResponse(data=TaskRead.model_validate(task))


@router.get("", response_model=TaskListResponse)
async def list_tasks(
    db: Annotated[AsyncSession, Depends(get_db)],
    current_user: Annotated[User, Depends(get_current_user)],
) -> TaskListResponse:
    tasks = await get_user_tasks(db, current_user)
    items = [TaskRead.model_validate(task) for task in tasks]
    return TaskListResponse(
        data=TaskListData(items=items),
        meta=TaskListMeta(total=len(items)),
    )


@router.get("/{task_id}", response_model=ApiResponse[TaskRead])
async def get_task(
    task_id: uuid.UUID,
    db: Annotated[AsyncSession, Depends(get_db)],
    current_user: Annotated[User, Depends(get_current_user)],
) -> ApiResponse[TaskRead]:
    try:
        task = await get_task_by_id(db, current_user, task_id)
    except TaskNotFoundError:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={"detail": "Task not found", "code": "TASK_NOT_FOUND"},
        ) from None
    except TaskAccessDeniedError:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail={"detail": "Access denied", "code": "TASK_ACCESS_DENIED"},
        ) from None

    return ApiResponse(data=TaskRead.model_validate(task))


@router.get("/{task_id}/analytics", response_model=ApiResponse[TaskAnalytics])
async def get_task_analytics_route(
    task_id: uuid.UUID,
    db: Annotated[AsyncSession, Depends(get_db)],
    current_user: Annotated[User, Depends(get_current_user)],
) -> ApiResponse[TaskAnalytics]:
    try:
        analytics = await get_task_analytics(db, current_user, task_id)
    except TaskNotFoundError:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={"detail": "Task not found", "code": "TASK_NOT_FOUND"},
        ) from None
    except TaskAccessDeniedError:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail={"detail": "Access denied", "code": "TASK_ACCESS_DENIED"},
        ) from None
    except TaskNotReadyError:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail={"detail": "Task is not ready for analytics", "code": "TASK_NOT_READY"},
        ) from None

    return ApiResponse(data=analytics)


@router.get("/{task_id}/download")
async def download_task(
    task_id: uuid.UUID,
    db: Annotated[AsyncSession, Depends(get_db)],
    current_user: Annotated[User, Depends(get_current_user)],
):
    try:
        task = await get_task_by_id(db, current_user, task_id)
        file_path = ensure_task_ready_for_download(task)
    except TaskNotFoundError:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={"detail": "Task not found", "code": "TASK_NOT_FOUND"},
        ) from None
    except TaskAccessDeniedError:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail={"detail": "Access denied", "code": "TASK_ACCESS_DENIED"},
        ) from None
    except TaskNotReadyError:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail={"detail": "Task is not ready for download", "code": "TASK_NOT_READY"},
        ) from None

    filename = f"cleaned_{task.original_filename}"
    return FileResponse(
        path=file_path,
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        filename=filename,
    )


@router.post("/{task_id}/distribute", response_model=ApiResponse[TaskRead])
async def distribute_task(
    task_id: uuid.UUID,
    body: TaskDistributeRequest,
    db: Annotated[AsyncSession, Depends(get_db)],
    current_user: Annotated[User, Depends(get_current_user)],
) -> ApiResponse[TaskRead]:
    try:
        task = await get_task_by_id(db, current_user, task_id)
        ensure_task_ready_for_distribute(task)
    except TaskNotFoundError:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={"detail": "Task not found", "code": "TASK_NOT_FOUND"},
        ) from None
    except TaskAccessDeniedError:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail={"detail": "Access denied", "code": "TASK_ACCESS_DENIED"},
        ) from None
    except TaskNotReadyError:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail={"detail": "Task is not ready for distribution", "code": "TASK_NOT_READY"},
        ) from None
    except TaskAlreadyDistributedError:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail={"detail": "Task already distributed", "code": "TASK_ALREADY_DISTRIBUTED"},
        ) from None

    from app.core.sync_database import SessionLocal

    sync_db = SessionLocal()
    try:
        distribute_leads(sync_db, task_id, body.assignees)
    except TableFormatError as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail={"detail": str(exc), "code": "DISTRIBUTION_FAILED"},
        ) from None
    finally:
        sync_db.close()

    await db.expire_all()
    refreshed = await get_task_by_id(db, current_user, task_id)
    return ApiResponse(data=TaskRead.model_validate(refreshed))
