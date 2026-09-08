"use client";

import { useTranslations } from "next-intl";

import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import type {
  ColumnMapping,
  ExtraColumnConfig,
  FormatConfig,
  FormatDetectionResult,
} from "@/types/format";

interface FormatWizardProps {
  detection: FormatDetectionResult;
  formatConfig: FormatConfig;
  onChange: (config: FormatConfig) => void;
}

export const FormatWizard = ({
  detection,
  formatConfig,
  onChange,
}: FormatWizardProps) => {
  const t = useTranslations("upload.formatWizard");

  const updateMapping = (field: keyof ColumnMapping, value: string) => {
    onChange({
      ...formatConfig,
      column_mapping: {
        ...formatConfig.column_mapping,
        [field]: value,
      },
      name_column_label:
        field === "name_column" ? value : formatConfig.name_column_label,
    });
  };

  const updateExtraColumn = (column: string, action: "ignore" | "filter") => {
    const existing = formatConfig.extra_columns.filter((item) => item.column !== column);
    const next: ExtraColumnConfig[] =
      action === "filter"
        ? [...existing, { column, action, filter_values: [] }]
        : [...existing, { column, action: "ignore", filter_values: [] }];
    onChange({ ...formatConfig, extra_columns: next });
  };

  const getExtraAction = (column: string): "ignore" | "filter" => {
    const found = formatConfig.extra_columns.find((item) => item.column === column);
    return found?.action === "filter" ? "filter" : "ignore";
  };

  return (
    <div className="space-y-4 rounded-xl border bg-muted/20 p-4">
      <div className="space-y-1">
        <h3 className="text-sm font-medium">{t("title")}</h3>
        <p className="text-xs text-muted-foreground">
          {t("detected", {
            format: detection.file_format,
            rows: detection.total_rows,
          })}
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <div className="space-y-2">
          <Label>{t("idColumn")}</Label>
          <Select
            value={formatConfig.column_mapping.id_column}
            onChange={(event) => updateMapping("id_column", event.target.value)}
          >
            {detection.detected_columns.map((column) => (
              <option key={`id-${column}`} value={column}>
                {column}
              </option>
            ))}
          </Select>
        </div>

        <div className="space-y-2">
          <Label>{t("nameColumn")}</Label>
          <Select
            value={formatConfig.column_mapping.name_column}
            onChange={(event) => updateMapping("name_column", event.target.value)}
          >
            {detection.detected_columns.map((column) => (
              <option key={`name-${column}`} value={column}>
                {column}
              </option>
            ))}
          </Select>
        </div>

        <div className="space-y-2">
          <Label>{t("emailColumn")}</Label>
          <Select
            value={formatConfig.column_mapping.email_column}
            onChange={(event) => updateMapping("email_column", event.target.value)}
          >
            {detection.detected_columns.map((column) => (
              <option key={`email-${column}`} value={column}>
                {column}
              </option>
            ))}
          </Select>
        </div>
      </div>

      {detection.extra_columns.length > 0 ? (
        <div className="space-y-2">
          <Label>{t("extraColumns")}</Label>
          {detection.extra_columns.map((column) => (
            <div key={column} className="flex items-center justify-between gap-3">
              <span className="text-sm">{column}</span>
              <Select
                className="w-40"
                value={getExtraAction(column)}
                onChange={(event) =>
                  updateExtraColumn(column, event.target.value as "ignore" | "filter")
                }
              >
                <option value="ignore">{t("ignore")}</option>
                <option value="filter">{t("filter")}</option>
              </Select>
            </div>
          ))}
        </div>
      ) : null}

      <div className="space-y-2">
        <Label>{t("typoFix")}</Label>
        <Select
          className="w-48"
          value={formatConfig.fix_gmail_typos ? "yes" : "no"}
          onChange={(event) =>
            onChange({ ...formatConfig, fix_gmail_typos: event.target.value === "yes" })
          }
        >
          <option value="yes">{t("yes")}</option>
          <option value="no">{t("no")}</option>
        </Select>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b">
              <th className="p-2">ID</th>
              <th className="p-2">{formatConfig.name_column_label}</th>
              <th className="p-2">Почта</th>
            </tr>
          </thead>
          <tbody>
            {detection.preview_rows.map((row) => (
              <tr key={`${row.lead_id}-${row.email}`} className="border-b">
                <td className="p-2 font-mono">{row.lead_id}</td>
                <td className="p-2">{row.full_name}</td>
                <td className="p-2 font-mono">{row.email}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export const buildFormatConfig = (
  detection: FormatDetectionResult,
  fixTypos = false,
): FormatConfig => ({
  column_mapping: detection.suggested_mapping,
  extra_columns: detection.extra_columns.map((column) => ({
    column,
    action: "ignore",
    filter_values: [],
  })),
  fix_gmail_typos: fixTypos,
  name_column_label:
    detection.suggested_mapping.name_column === "ФИО" ||
    detection.suggested_mapping.name_column === "Название"
      ? detection.suggested_mapping.name_column
      : "ФИО",
  is_standard_format: detection.is_standard_format,
});
