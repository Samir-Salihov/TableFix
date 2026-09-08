"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";

import { SystemLogsTable } from "@/components/features/admin/system-logs-table";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useAdminLogs } from "@/hooks/use-admin-logs";

export default function AdminLogsPage() {
  const t = useTranslations("admin.logs");
  const [logType, setLogType] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const { data, isLoading, isError, refetch } = useAdminLogs({
    logType,
    dateFrom,
    dateTo,
  });

  const logs = data?.data.items ?? [];

  return (
    <div className="space-y-8">
      <div className="space-y-2">
        <h1 className="text-3xl font-bold tracking-tight">{t("title")}</h1>
        <p className="text-muted-foreground">{t("subtitle")}</p>
      </div>

      <Card className="rounded-xl border bg-card shadow-sm">
        <CardHeader>
          <CardTitle className="text-xl font-semibold">{t("listTitle")}</CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? <Skeleton className="h-48 w-full" /> : null}
          {isError ? (
            <div className="flex items-center justify-between rounded-lg border border-border p-4">
              <p className="text-sm text-muted-foreground">{t("loadError")}</p>
              <Button variant="outline" size="sm" onClick={() => void refetch()}>
                {t("retry")}
              </Button>
            </div>
          ) : null}
          {!isLoading && !isError ? (
            <SystemLogsTable
              logs={logs}
              logType={logType}
              dateFrom={dateFrom}
              dateTo={dateTo}
              onLogTypeChange={setLogType}
              onDateFromChange={setDateFrom}
              onDateToChange={setDateTo}
            />
          ) : null}
        </CardContent>
      </Card>
    </div>
  );
}
