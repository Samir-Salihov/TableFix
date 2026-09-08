import json
import uuid
from dataclasses import asdict, dataclass
from pathlib import Path

from openpyxl import Workbook
from sqlalchemy import delete
from sqlalchemy.orm import Session

from app.models.removed_lead import RemovalReason, RemovedLead
from app.models.task import PipelineStage, Task, TaskStatus
from app.schemas.format import FormatConfig
from app.services.format_detector import apply_format_config, default_format_config, parse_table_raw


@dataclass
class LeadRow:
    lead_id: str
    full_name: str
    email: str
    original_row_index: int
    assignee: str | None = None


class TableFormatError(Exception):
    pass


def _get_format_config(task: Task) -> FormatConfig:
    if task.format_config:
        return FormatConfig.model_validate(task.format_config)
    return default_format_config()


def _output_columns(config: FormatConfig, include_assignee: bool) -> tuple[str, ...]:
    name_label = config.name_column_label or "ФИО"
    if include_assignee:
        return ("ID", name_label, "Почта", "Ответственный")
    return ("ID", name_label, "Почта")


def _cleaned_json_path(task_dir: Path) -> Path:
    return task_dir / "cleaned.json"


def parse_table(path: Path, config: FormatConfig | None = None) -> list[LeadRow]:
    config = config or default_format_config()
    headers, data_rows = parse_table_raw(path)
    raw_rows = apply_format_config(headers, data_rows, config)

    return [
        LeadRow(
            lead_id=str(row.values["lead_id"]),
            full_name=str(row.values["full_name"]),
            email=str(row.values["email"]).strip(),
            original_row_index=row.original_row_index,
        )
        for row in raw_rows
    ]


def write_cleaned_xlsx(
    rows: list[LeadRow],
    path: Path,
    config: FormatConfig,
) -> None:
    workbook = Workbook()
    sheet = workbook.active
    if sheet is None:
        raise TableFormatError("Cannot create workbook sheet")

    sheet.append(list(_output_columns(config, include_assignee=False)))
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


def write_distributed_xlsx(
    rows: list[LeadRow],
    assignees: list[str],
    path: Path,
    config: FormatConfig,
) -> None:
    workbook = Workbook()
    sheet = workbook.active
    if sheet is None:
        raise TableFormatError("Cannot create workbook sheet")

    sheet.append(list(_output_columns(config, include_assignee=True)))
    assignment = _distribute_assignees(len(rows), assignees)

    for row, assignee in zip(rows, assignment, strict=True):
        row.assignee = assignee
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
    format_config = _get_format_config(task)

    try:
        task.pipeline_stage = PipelineStage.VALIDATING
        db.commit()

        leads = parse_table(Path(task.file_path), format_config)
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
        write_cleaned_xlsx(valid_leads, cleaned_path, format_config)
        _save_cleaned_rows(task_dir, valid_leads)

        task.valid_count = len(valid_leads)
        task.removed_count = removed_count
        task.cleaned_file_path = str(cleaned_path)
        task.status = TaskStatus.COMPLETED
        task.pipeline_stage = PipelineStage.READY
        db.commit()
    except Exception as exc:
        db.rollback()
        task = db.get(Task, task_id)
        if task is not None:
            task.status = TaskStatus.FAILED
            task.error_message = str(exc)
            db.commit()
        raise


def distribute_leads(
    db: Session,
    task_id: uuid.UUID,
    assignees: list[str],
    assignee_details: list[dict] | None = None,
) -> Task:
    task = db.get(Task, task_id)
    if task is None:
        raise TableFormatError(f"Task {task_id} not found")

    if task.status != TaskStatus.COMPLETED:
        raise TableFormatError("Task is not ready for distribution")

    if task.assignees is not None:
        raise TableFormatError("Task already distributed")

    format_config = _get_format_config(task)
    task.pipeline_stage = PipelineStage.DISTRIBUTING
    db.commit()

    task_dir = Path(task.file_path).parent
    rows = _load_cleaned_rows(task_dir)
    cleaned_path = task_dir / "cleaned.xlsx"
    write_distributed_xlsx(rows, assignees, cleaned_path, format_config)
    _save_cleaned_rows(task_dir, rows)

    task.assignees = assignees
    task.assignee_details = assignee_details
    task.cleaned_file_path = str(cleaned_path)
    task.pipeline_stage = PipelineStage.READY
    db.commit()
    db.refresh(task)
    return task
