from pydantic import BaseModel, Field


class ColumnMapping(BaseModel):
    id_column: str
    name_column: str
    email_column: str


class ExtraColumnConfig(BaseModel):
    column: str
    action: str = "ignore"
    filter_values: list[str] = Field(default_factory=list)


class FormatConfig(BaseModel):
    column_mapping: ColumnMapping
    extra_columns: list[ExtraColumnConfig] = Field(default_factory=list)
    fix_gmail_typos: bool = False
    name_column_label: str = "ФИО"
    is_standard_format: bool = False


class FormatPreviewRow(BaseModel):
    lead_id: str
    full_name: str
    email: str


class FormatQuestion(BaseModel):
    id: str
    text: str
    options: list[str]


class FormatDetectionResult(BaseModel):
    detected_columns: list[str]
    suggested_mapping: ColumnMapping
    extra_columns: list[str]
    confidence: float
    is_standard_format: bool
    file_format: str
    preview_rows: list[FormatPreviewRow]
    total_rows: int
    questions: list[FormatQuestion] = Field(default_factory=list)
