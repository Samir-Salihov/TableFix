"use client";

import { useTranslations } from "next-intl";

import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import type { LogType, SystemLog } from "@/types/admin";

interface SystemLogsTableProps {
  logs: SystemLog[];
  logType: string;
  dateFrom: string;
  dateTo: string;
  onLogTypeChange: (value: string) => void;
  onDateFromChange: (value: string) => void;
  onDateToChange: (value: string) => void;
}

const levelVariant = (level: string): "default" | "destructive" | "secondary" => {
  if (level === "error") {
    return "destructive";
  }
  if (level === "warning") {
    return "secondary";
  }
  return "default";
};

export const SystemLogsTable = ({
  logs,
  logType,
  dateFrom,
  dateTo,
  onLogTypeChange,
  onDateFromChange,
  onDateToChange,
}: SystemLogsTableProps) => {
  const t = useTranslations("admin.logs");

  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="space-y-2">
          <Label htmlFor="log-type">{t("typeFilter")}</Label>
          <Select
            id="log-type"
            value={logType}
            onChange={(event) => onLogTypeChange(event.target.value)}
          >
            <option value="">{t("allTypes")}</option>
            <option value="auth">{t("types.auth")}</option>
            <option value="processing">{t("types.processing")}</option>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="date-from">{t("dateFrom")}</Label>
          <Input
            id="date-from"
            type="date"
            value={dateFrom}
            onChange={(event) => onDateFromChange(event.target.value)}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="date-to">{t("dateTo")}</Label>
          <Input
            id="date-to"
            type="date"
            value={dateTo}
            onChange={(event) => onDateToChange(event.target.value)}
          />
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[720px] text-sm">
          <thead>
            <tr className="border-b border-border text-left text-muted-foreground">
              <th className="px-3 py-2 font-medium">{t("type")}</th>
              <th className="px-3 py-2 font-medium">{t("level")}</th>
              <th className="px-3 py-2 font-medium">{t("message")}</th>
              <th className="px-3 py-2 font-medium">{t("time")}</th>
            </tr>
          </thead>
          <tbody>
            {logs.map((log) => (
              <tr key={log.id} className="border-b border-border/50">
                <td className="px-3 py-2">
                  <Badge variant="secondary">{t(`types.${log.log_type as LogType}`)}</Badge>
                </td>
                <td className="px-3 py-2">
                  <Badge variant={levelVariant(log.level)}>{log.level}</Badge>
                </td>
                <td className="px-3 py-2">{log.message}</td>
                <td className="px-3 py-2 text-xs text-muted-foreground">
                  {new Date(log.created_at).toLocaleString()}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
