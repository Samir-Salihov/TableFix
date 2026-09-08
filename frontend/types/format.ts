export interface ColumnMapping {
  id_column: string;
  name_column: string;
  email_column: string;
}

export interface ExtraColumnConfig {
  column: string;
  action: "ignore" | "filter";
  filter_values: string[];
}

export interface FormatConfig {
  column_mapping: ColumnMapping;
  extra_columns: ExtraColumnConfig[];
  fix_gmail_typos: boolean;
  name_column_label: string;
  is_standard_format: boolean;
}

export interface FormatPreviewRow {
  lead_id: string;
  full_name: string;
  email: string;
}

export interface FormatQuestion {
  id: string;
  text: string;
  options: string[];
}

export interface FormatDetectionResult {
  detected_columns: string[];
  suggested_mapping: ColumnMapping;
  extra_columns: string[];
  confidence: number;
  is_standard_format: boolean;
  file_format: string;
  preview_rows: FormatPreviewRow[];
  total_rows: number;
  questions: FormatQuestion[];
}
