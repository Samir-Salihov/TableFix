import re
from dataclasses import dataclass
from html.parser import HTMLParser
from pathlib import Path

import xlrd
from openpyxl import load_workbook

from app.schemas.format import (
    ColumnMapping,
    ExtraColumnConfig,
    FormatConfig,
    FormatDetectionResult,
    FormatPreviewRow,
    FormatQuestion,
)

ID_SYNONYMS = frozenset({"id", "№", "lead_id", "номер", "ид"})
EMAIL_SYNONYMS = frozenset({"почта", "email", "e-mail", "e_mail", "mail", "емейл"})
NAME_SYNONYMS = frozenset({"фио", "название", "name", "контакт", "имя", "ф.и.о."})
STAGE_SYNONYMS = frozenset({"стадия", "stage", "status", "статус"})

OLE_COMPOUND_SIGNATURE = b"\xd0\xcf\x11\xe0"

GMAIL_TYPO_PATTERNS = (
    "gamil.com",
    "gmali.com",
    "gimal.com",
    "gemail.com",
    "gemali.com",
    "gmal.com",
    "gimel.com",
    "agmail.com",
    "gmail.co",
    "gmail.come",
    "gmail.comp",
    "gmil.com",
)


@dataclass
class RawTableRow:
    values: dict[str, str]
    original_row_index: int


class HtmlTableParser(HTMLParser):
    def __init__(self) -> None:
        super().__init__()
        self.in_thead = False
        self.in_th = False
        self.in_td = False
        self.headers: list[str] = []
        self.rows: list[list[str]] = []
        self._current_row: list[str] = []
        self._current_cell = ""

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        if tag == "thead":
            self.in_thead = True
        elif tag == "tbody":
            self.in_thead = False
        elif tag == "th":
            self.in_th = True
            self._current_cell = ""
        elif tag == "td":
            self.in_td = True
            self._current_cell = ""
        elif tag == "tr" and not self.in_thead:
            self._current_row = []

    def handle_endtag(self, tag: str) -> None:
        if tag in {"thead", "tbody"}:
            self.in_thead = False
        elif tag == "th":
            self.in_th = False
            self.headers.append(self._current_cell.strip())
        elif tag == "td":
            self.in_td = False
            self._current_row.append(self._current_cell.strip())
        elif tag == "tr" and not self.in_thead and self._current_row:
            self.rows.append(self._current_row)

    def handle_data(self, data: str) -> None:
        if self.in_th or self.in_td:
            self._current_cell += data


def _normalize_header(value: str) -> str:
    return value.strip().lower().replace("ё", "е")


def _match_synonym(header: str, synonyms: frozenset[str]) -> bool:
    normalized = _normalize_header(header)
    return normalized in synonyms or any(s in normalized for s in synonyms)


def _suggest_mapping(headers: list[str]) -> ColumnMapping:
    id_col = next((h for h in headers if _match_synonym(h, ID_SYNONYMS)), headers[0])
    email_col = next(
        (h for h in headers if _match_synonym(h, EMAIL_SYNONYMS)),
        headers[min(2, len(headers) - 1)],
    )
    name_col = next(
        (h for h in headers if _match_synonym(h, NAME_SYNONYMS) and h != email_col),
        headers[min(1, len(headers) - 1)],
    )
    return ColumnMapping(id_column=id_col, name_column=name_col, email_column=email_col)


def _is_standard_format(headers: list[str], mapping: ColumnMapping) -> bool:
    normalized = {_normalize_header(h): h for h in headers}
    return (
        normalized.get("id") == mapping.id_column
        and normalized.get("фио") == mapping.name_column
        and normalized.get("почта") == mapping.email_column
    )


def _read_file_head(path: Path, size: int = 4096) -> bytes:
    return path.read_bytes()[:size]


def _looks_like_html(head_bytes: bytes) -> bool:
    text = head_bytes.decode("utf-8-sig", errors="ignore").lower()
    return "<html" in text or "<table" in text


def _is_ole_compound(head_bytes: bytes) -> bool:
    return len(head_bytes) >= 4 and head_bytes[:4] == OLE_COMPOUND_SIGNATURE


def detect_file_format(path: Path) -> str:
    suffix = path.suffix.lower()
    head_bytes = _read_file_head(path)

    if _looks_like_html(head_bytes):
        return "html_table"

    if suffix == ".xlsx":
        return "xlsx"

    if suffix == ".xls":
        if _is_ole_compound(head_bytes):
            return "xls"
        raise ValueError(
            "Unsupported .xls format. Use .xlsx or an HTML-based CRM export (.xls/.html)."
        )

    if suffix in {".html", ".htm"}:
        raise ValueError("No HTML table found in file")

    raise ValueError(f"Unsupported file format: {suffix}")


def _parse_html_table(path: Path) -> tuple[list[str], list[list[str]]]:
    parser = HtmlTableParser()
    parser.feed(path.read_text(encoding="utf-8-sig"))
    if not parser.headers:
        raise ValueError("No table headers found in HTML file")
    return parser.headers, parser.rows


def _rows_from_sheet_values(rows_iter) -> tuple[list[str], list[list[str]]]:
    header_row = next(rows_iter, None)
    if header_row is None:
        raise ValueError("File is empty")

    headers = [str(cell).strip() if cell is not None else "" for cell in header_row]
    data_rows: list[list[str]] = []
    for row in rows_iter:
        if row is None or all(cell is None or str(cell).strip() == "" for cell in row):
            continue
        data_rows.append([str(cell).strip() if cell is not None else "" for cell in row])

    return headers, data_rows


def _parse_xlsx_table(path: Path) -> tuple[list[str], list[list[str]]]:
    try:
        workbook = load_workbook(path, read_only=True, data_only=True)
    except Exception as exc:
        if _looks_like_html(_read_file_head(path)):
            return _parse_html_table(path)
        message = str(exc).lower()
        if "xls" in message or "xlrd" in message:
            raise ValueError(
                "This file is a legacy .xls spreadsheet. "
                "Please convert it to .xlsx or upload an HTML CRM export."
            ) from exc
        raise

    sheet = workbook.active
    if sheet is None:
        workbook.close()
        raise ValueError("Workbook has no active sheet")

    headers, data_rows = _rows_from_sheet_values(sheet.iter_rows(values_only=True))
    workbook.close()
    return headers, data_rows


def _parse_xls_table(path: Path) -> tuple[list[str], list[list[str]]]:
    workbook = xlrd.open_workbook(path)
    sheet = workbook.sheet_by_index(0)
    if sheet.nrows == 0:
        raise ValueError("File is empty")

    headers = [str(sheet.cell_value(0, col)).strip() for col in range(sheet.ncols)]
    data_rows: list[list[str]] = []
    for row_index in range(1, sheet.nrows):
        row = [str(sheet.cell_value(row_index, col)).strip() for col in range(sheet.ncols)]
        if all(cell == "" for cell in row):
            continue
        data_rows.append(row)

    return headers, data_rows


def parse_table_raw(path: Path) -> tuple[list[str], list[list[str]]]:
    file_format = detect_file_format(path)
    if file_format == "html_table":
        return _parse_html_table(path)
    if file_format == "xls":
        return _parse_xls_table(path)
    return _parse_xlsx_table(path)


def _row_to_dict(headers: list[str], row: list[str]) -> dict[str, str]:
    result: dict[str, str] = {}
    for index, header in enumerate(headers):
        result[header] = row[index] if index < len(row) else ""
    return result


def _should_skip_row(
    values: dict[str, str],
    extra_columns: list[ExtraColumnConfig],
) -> bool:
    for extra in extra_columns:
        if extra.action != "filter":
            continue
        cell_value = values.get(extra.column, "").strip()
        if cell_value in extra.filter_values:
            return True
    return False


def fix_gmail_typo(email: str) -> str:
    normalized = email.strip().lower()
    local, _, domain = normalized.partition("@")
    if not local:
        return normalized

    for typo in GMAIL_TYPO_PATTERNS:
        if domain == typo or domain.endswith(f".{typo}"):
            return f"{local}@gmail.com"

    typo_in_domain = re.search(
        r"(gamil|gmali|gimal|gemail|gemali|gmal|gimel|agmail|gmil)",
        domain,
    )
    if typo_in_domain:
        return f"{local}@gmail.com"

    if domain in {"gmail.co", "gmail.come", "gmail.comp"}:
        return f"{local}@gmail.com"

    return normalized


def apply_format_config(
    headers: list[str],
    data_rows: list[list[str]],
    config: FormatConfig,
) -> list[RawTableRow]:
    mapping = config.column_mapping
    for column_name in (mapping.id_column, mapping.name_column, mapping.email_column):
        if column_name not in headers:
            raise ValueError(f"Mapped column not found: {column_name}")

    leads: list[RawTableRow] = []
    for row_index, row in enumerate(data_rows, start=2):
        values = _row_to_dict(headers, row)
        if _should_skip_row(values, config.extra_columns):
            continue

        email = values.get(mapping.email_column, "").strip()
        if config.fix_gmail_typos:
            email = fix_gmail_typo(email)

        leads.append(
            RawTableRow(
                values={
                    "lead_id": values.get(mapping.id_column, ""),
                    "full_name": values.get(mapping.name_column, ""),
                    "email": email,
                },
                original_row_index=row_index,
            )
        )

    return leads


def detect_format(path: Path) -> FormatDetectionResult:
    headers, data_rows = parse_table_raw(path)
    headers = [h for h in headers if h]
    if not headers:
        raise ValueError("No columns detected")

    mapping = _suggest_mapping(headers)
    mapped_cols = {mapping.id_column, mapping.name_column, mapping.email_column}
    extra = [h for h in headers if h not in mapped_cols]

    is_standard = _is_standard_format(headers, mapping)
    confidence = 1.0 if is_standard else 0.75 if len(headers) <= 6 else 0.5

    preview: list[FormatPreviewRow] = []
    for row in data_rows[:5]:
        values = _row_to_dict(headers, row)
        preview.append(
            FormatPreviewRow(
                lead_id=values.get(mapping.id_column, ""),
                full_name=values.get(mapping.name_column, ""),
                email=values.get(mapping.email_column, ""),
            )
        )

    questions: list[FormatQuestion] = []
    if not is_standard:
        questions.append(
            FormatQuestion(
                id="fix_gmail_typos",
                text="Исправлять опечатки в домене Gmail (gamil.com → gmail.com)?",
                options=["yes", "no"],
            )
        )
        for column in extra:
            if _match_synonym(column, STAGE_SYNONYMS):
                questions.append(
                    FormatQuestion(
                        id=f"extra_{column}",
                        text=f"Колонка «{column}» — игнорировать или использовать для фильтрации?",
                        options=["ignore", "filter"],
                    )
                )

    file_format = detect_file_format(path)
    name_label = mapping.name_column if mapping.name_column in {"ФИО", "Название"} else "ФИО"

    return FormatDetectionResult(
        detected_columns=headers,
        suggested_mapping=mapping,
        extra_columns=extra,
        confidence=confidence,
        is_standard_format=is_standard,
        file_format=file_format,
        preview_rows=preview,
        total_rows=len(data_rows),
        questions=questions,
    )


def default_format_config(headers: list[str] | None = None) -> FormatConfig:
    if headers:
        mapping = _suggest_mapping(headers)
        is_standard = _is_standard_format(headers, mapping)
        return FormatConfig(
            column_mapping=mapping,
            name_column_label=mapping.name_column
            if mapping.name_column in {"ФИО", "Название"}
            else "ФИО",
            is_standard_format=is_standard,
        )
    return FormatConfig(
        column_mapping=ColumnMapping(id_column="ID", name_column="ФИО", email_column="Почта"),
        is_standard_format=True,
        name_column_label="ФИО",
    )
