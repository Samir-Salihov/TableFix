from collections import Counter
from pathlib import Path

from openpyxl import load_workbook
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.models.removed_lead import RemovalReason, RemovedLead
from app.models.task import Task, TaskStatus
from app.models.user import User
from app.schemas.analytics import AssigneeDistribution, RemovedLeadRead, TaskAnalytics
from app.services.task_exceptions import TaskAccessDeniedError, TaskNotFoundError, TaskNotReadyError


async def get_task_analytics(
    db: AsyncSession,
    user: User,
    task_id,
) -> TaskAnalytics:
    result = await db.execute(
        select(Task)
        .options(selectinload(Task.removed_leads))
        .where(Task.id == task_id)
    )
    task = result.scalar_one_or_none()

    if task is None:
        raise TaskNotFoundError
    if task.user_id != user.id:
        raise TaskAccessDeniedError
    if task.status != TaskStatus.COMPLETED:
        raise TaskNotReadyError

    duplicate_result = await db.execute(
        select(func.count(RemovedLead.id)).where(
            RemovedLead.task_id == task.id,
            RemovedLead.reason == RemovalReason.DUPLICATE,
        )
    )
    duplicate_count = duplicate_result.scalar_one()

    removed_leads = sorted(
        task.removed_leads,
        key=lambda lead: lead.original_row_index,
    )

    return TaskAnalytics(
        task_id=task.id,
        original_filename=task.original_filename,
        total_rows=task.total_rows,
        valid_count=task.valid_count,
        removed_count=task.removed_count,
        duplicate_count=duplicate_count,
        removed_leads=[RemovedLeadRead.model_validate(lead) for lead in removed_leads],
        distribution=_get_distribution(task),
    )


def _get_distribution(task: Task) -> list[AssigneeDistribution]:
    if not task.cleaned_file_path:
        return []

    path = Path(task.cleaned_file_path)
    if not path.exists():
        return []

    workbook = load_workbook(path, read_only=True, data_only=True)
    sheet = workbook.active
    if sheet is None:
        workbook.close()
        return []

    rows_iter = sheet.iter_rows(values_only=True)
    header_row = next(rows_iter, None)
    if header_row is None:
        workbook.close()
        return []

    headers = [str(cell).strip() if cell is not None else "" for cell in header_row]
    try:
        assignee_index = headers.index("Ответственный")
    except ValueError:
        workbook.close()
        return []

    counts: Counter[str] = Counter()
    for row in rows_iter:
        if row is None or assignee_index >= len(row):
            continue
        value = row[assignee_index]
        if value is None or str(value).strip() == "":
            continue
        counts[str(value).strip()] += 1

    workbook.close()

    return [
        AssigneeDistribution(name=name, count=count)
        for name, count in counts.most_common()
    ]
