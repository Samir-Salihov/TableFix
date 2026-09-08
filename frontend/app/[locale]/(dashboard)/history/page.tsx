"use client";

import { BarChart3, Download, Loader2 } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useTranslations } from "next-intl";

import { TaskStatusBadge } from "@/components/features/history/task-status-badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useApiToken } from "@/hooks/use-api-token";
import { apiDownload, apiGetList } from "@/lib/api";
import { getCleanedDownloadFilename } from "@/lib/utils";
import { cn } from "@/lib/utils";
import type { Task, TaskListMeta } from "@/types/task";
import { useQuery } from "@tanstack/react-query";

export default function HistoryPage() {
  const t = useTranslations("history");
  const params = useParams<{ locale: string }>();
  const locale = params.locale;
  const token = useApiToken();

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["tasks", token],
    queryFn: () =>
      apiGetList<{ items: Task[] }, TaskListMeta>("/api/v1/tasks", token),
    enabled: Boolean(token),
  });

  const tasks = data?.data.items ?? [];

  const handleDownload = async (task: Task) => {
    if (!token) {
      return;
    }
    await apiDownload(
      `/api/v1/tasks/${task.id}/download`,
      token,
      getCleanedDownloadFilename(task.original_filename),
    );
  };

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
        <CardContent className="space-y-4">
          {isLoading ? (
            <div className="space-y-3">
              <Skeleton className="h-16 w-full" />
              <Skeleton className="h-16 w-full" />
            </div>
          ) : null}

          {isError ? (
            <div className="flex items-center justify-between rounded-lg border border-border p-4">
              <p className="text-sm text-muted-foreground">{t("loadError")}</p>
              <Button variant="outline" size="sm" onClick={() => void refetch()}>
                {t("retry")}
              </Button>
            </div>
          ) : null}

          {!isLoading && !isError && tasks.length === 0 ? (
            <p className="text-sm text-muted-foreground">{t("empty")}</p>
          ) : null}

          {!isLoading && !isError
            ? tasks.map((task) => (
                <div
                  key={task.id}
                  className="flex flex-col gap-3 rounded-lg border border-border p-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="space-y-1">
                    <p className="text-sm font-medium">{task.original_filename}</p>
                    <p className="text-xs text-muted-foreground">
                      {t("stats", {
                        total: task.total_rows,
                        valid: task.valid_count,
                        removed: task.removed_count,
                      })}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <TaskStatusBadge
                      status={task.status}
                      label={t(`status.${task.status}`)}
                    />
                    {task.status === "completed" ? (
                      <>
                        <Link
                          href={`/${locale}/analytics/${task.id}`}
                          className={cn(buttonVariants({ variant: "outline", size: "sm" }))}
                        >
                          <BarChart3 className="size-4" />
                          {t("analytics")}
                        </Link>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => void handleDownload(task)}
                        >
                          <Download className="size-4" />
                          {t("download")}
                        </Button>
                      </>
                    ) : null}
                    {task.status === "processing" || task.status === "pending" ? (
                      <Loader2 className="size-4 animate-spin text-muted-foreground" />
                    ) : null}
                  </div>
                </div>
              ))
            : null}
        </CardContent>
      </Card>
    </div>
  );
}
