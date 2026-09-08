"use client";

import { useTranslations } from "next-intl";

import { Badge } from "@/components/ui/badge";
import type { WebhookLog } from "@/types/webhook";
import { cn } from "@/lib/utils";

interface WebhookLogsTableProps {
  logs: WebhookLog[];
}

const statusVariant = (code: number | null): "default" | "destructive" | "secondary" => {
  if (code === null) {
    return "secondary";
  }
  if (code >= 200 && code < 300) {
    return "default";
  }
  return "destructive";
};

export const WebhookLogsTable = ({ logs }: WebhookLogsTableProps) => {
  const t = useTranslations("webhooks");

  if (logs.length === 0) {
    return <p className="text-sm text-muted-foreground">{t("logs.empty")}</p>;
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[480px] text-sm">
        <thead>
          <tr className="border-b border-border text-left text-muted-foreground">
            <th className="px-3 py-2 font-medium">{t("logs.event")}</th>
            <th className="px-3 py-2 font-medium">{t("logs.status")}</th>
            <th className="px-3 py-2 font-medium">{t("logs.attempt")}</th>
            <th className="px-3 py-2 font-medium">{t("logs.time")}</th>
          </tr>
        </thead>
        <tbody>
          {logs.map((log) => (
            <tr
              key={log.id}
              className={cn("border-b border-border/50", "even:bg-muted/20")}
            >
              <td className="px-3 py-2 font-mono text-xs">{log.event}</td>
              <td className="px-3 py-2">
                <Badge variant={statusVariant(log.status_code)}>
                  {log.status_code ?? t("logs.noResponse")}
                </Badge>
              </td>
              <td className="px-3 py-2">{log.attempt}</td>
              <td className="px-3 py-2 text-xs text-muted-foreground">
                {new Date(log.created_at).toLocaleString()}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};
