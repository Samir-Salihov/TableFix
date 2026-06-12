import json
import uuid
from dataclasses import asdict, dataclass
from pathlib import Path

from openpyxl import Workbook, load_workbook
from sqlalchemy import delete
from sqlalchemy.orm import Session

from app.core.config import settings
from app.models.removed_lead import RemovalReason, RemovedLead
from app.models.task import Task, TaskStatus
REQUIRED_COLUMNS = ("ID", "ФИО", "Почта")
OUTPUT_COLUMNS = ("ID", "ФИО", "Почта", "Ответственный")


@dataclass
class LeadRow:
    lead_id: str
    full_name: str
    email: str
    original_row_index: int


class TableFormatError(Exception):
    pass


def _cleaned_json_path(task_dir: Path) -> Path:
    return task_dir / "cleaned.json"


def parse_xlsx(path: Path) -> list[LeadRow]:
    workbook = load_workbook(path, read_only=True, data_only=True)
    sheet = workbook.active
    if sheet is None:
        raise TableFormatError("Workbook has no active sheet")

    rows_iter = sheet.iter_rows(values_only=True)
    header_row = next(rows_iter, None)
    if header_row is None:
        raise TableFormatError("File is empty")

    headers = [str(cell).strip() if cell is not None else "" for cell in header_row]
    column_map: dict[str, int] = {}
    for column_name in REQUIRED_COLUMNS:
        try:
            column_map[column_name] = headers.index(column_name)
        except ValueError as exc:
            raise TableFormatError(f"Missing required column: {column_name}") from exc

    leads: list[LeadRow] = []
    for row_index, row in enumerate(rows_iter, start=2):
        if row is None or all(cell is None or str(cell).strip() == "" for cell in row):
            continue

        lead_id = str(row[column_map["ID"]] if row[column_map["ID"]] is not None else "")
        full_name = str(
            row[column_map["ФИО"]] if row[column_map["ФИО"]] is not None else ""
        )
        email = str(
            row[column_map["Почта"]] if row[column_map["Почта"]] is not None else ""
        ).strip()

        leads.append(
            LeadRow(
                lead_id=lead_id,
                full_name=full_name,
                email=email,
                original_row_index=row_index,
            )
        )

    workbook.close()
    return leads


def write_cleaned_xlsx(rows: list[LeadRow], path: Path) -> None:
    workbook = Workbook()
    sheet = workbook.active
    if sheet is None:
        raise TableFormatError("Cannot create workbook sheet")

    sheet.append(list(REQUIRED_COLUMNS))
    for row in rows:
        sheet.append([row.lead_id, row.full_name, row.email])

    path.parent.mkdir(parents=True, exist_ok=True)
    workbook.save(path)
    workbook.close()


def _distribute_assignees(count: int, assignees: list[str]) -> list[str]:
    if not assignees:
        return []

    base_count = count // len(assignees)
    remainder = count % len(assignees)
    result: list[str] = []

    for index, name in enumerate(assignees):
        bucket_size = base_count + (1 if index < remainder else 0)
        result.extend([name] * bucket_size)

    return result


def write_distributed_xlsx(rows: list[LeadRow], assignees: list[str], path: Path) -> None:
    workbook = Workbook()
    sheet = workbook.active
    if sheet is None:
        raise TableFormatError("Cannot create workbook sheet")

    sheet.append(list(OUTPUT_COLUMNS))
    assignment = _distribute_assignees(len(rows), assignees)

    for row, assignee in zip(rows, assignment, strict=True):
        sheet.append([row.lead_id, row.full_name, row.email, assignee])

    path.parent.mkdir(parents=True, exist_ok=True)
    workbook.save(path)
    workbook.close()


def _save_cleaned_rows(task_dir: Path, rows: list[LeadRow]) -> None:
    payload = [asdict(row) for row in rows]
    _cleaned_json_path(task_dir).write_text(
        json.dumps(payload, ensure_ascii=False),
        encoding="utf-8",
    )


def _load_cleaned_rows(task_dir: Path) -> list[LeadRow]:
    data = json.loads(_cleaned_json_path(task_dir).read_text(encoding="utf-8"))
    return [LeadRow(**item) for item in data]


def process_table(db: Session, task_id: uuid.UUID) -> None:
    task = db.get(Task, task_id)
    if task is None:
        raise TableFormatError(f"Task {task_id} not found")

    task_dir = Path(task.file_path).parent
    cleaned_path = task_dir / "cleaned.xlsx"

    try:
        leads = parse_xlsx(Path(task.file_path))
        task.total_rows = len(leads)

        db.execute(delete(RemovedLead).where(RemovedLead.task_id == task.id))

        valid_leads: list[LeadRow] = []
        seen_emails: set[str] = set()
        removed_count = 0

        from app.services.email_validator import build_checkers, verify_mx_smtp
        from app.services.settings_service import get_cached_validation_settings_sync
        from app.services.template_service import load_filter_config_for_task_sync

        filter_config = load_filter_config_for_task_sync(db, task)
        validation_settings = get_cached_validation_settings_sync(db)
        steps = filter_config.steps
        checkers = build_checkers(
            steps,
            filter_config,
            global_junk_words=validation_settings.junk_words,
        )

        for lead in leads:
            email_key = lead.email.strip().lower()
            rejected = False

            for checker in checkers:
                step_result = checker(lead.email)
                if not step_result.valid:
                    db.add(
                        RemovedLead(
                            task_id=task.id,
                            original_row_index=lead.original_row_index,
                            full_name=lead.full_name,
                            email=lead.email,
                            reason=step_result.reason or RemovalReason.INVALID_SYNTAX,
                        )
                    )
                    removed_count += 1
                    rejected = True
                    break

            if rejected:
                continue

            if steps.duplicate and email_key in seen_emails:
                db.add(
                    RemovedLead(
                        task_id=task.id,
                        original_row_index=lead.original_row_index,
                        full_name=lead.full_name,
                        email=lead.email,
                        reason=RemovalReason.DUPLICATE,
                    )
                )
                removed_count += 1
                continue

            if steps.smtp and validation_settings.smtp_enabled:
                smtp_result = verify_mx_smtp(lead.email, filter_config)
                if not smtp_result.valid:
                    db.add(
                        RemovedLead(
                            task_id=task.id,
                            original_row_index=lead.original_row_index,
                            full_name=lead.full_name,
                            email=lead.email,
                            reason=RemovalReason.SMTP_FAILED,
                        )
                    )
                    removed_count += 1
                    continue

            if steps.duplicate:
                seen_emails.add(email_key)
            valid_leads.append(lead)

        valid_leads.sort(key=lambda item: item.original_row_index)
        write_cleaned_xlsx(valid_leads, cleaned_path)
        _save_cleaned_rows(task_dir, valid_leads)

        task.valid_count = len(valid_leads)
        task.removed_count = removed_count
        task.cleaned_file_path = str(cleaned_path)
        task.status = TaskStatus.COMPLETED
        db.commit()
    except Exception as exc:
        db.rollback()
        task = db.get(Task, task_id)
        if task is not None:
            task.status = TaskStatus.FAILED
            task.error_message = str(exc)
            db.commit()
        raise


def distribute_leads(db: Session, task_id: uuid.UUID, assignees: list[str]) -> Task:
    task = db.get(Task, task_id)
    if task is None:
        raise TableFormatError(f"Task {task_id} not found")

    if task.status != TaskStatus.COMPLETED:
        raise TableFormatError("Task is not ready for distribution")

    if task.assignees is not None:
        raise TableFormatError("Task already distributed")

    task_dir = Path(task.file_path).parent
    rows = _load_cleaned_rows(task_dir)
    cleaned_path = task_dir / "cleaned.xlsx"
    write_distributed_xlsx(rows, assignees, cleaned_path)

    task.assignees = assignees
    task.cleaned_file_path = str(cleaned_path)
    db.commit()
    db.refresh(task)
    return task
