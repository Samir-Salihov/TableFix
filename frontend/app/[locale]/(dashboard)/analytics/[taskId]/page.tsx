"use client";

import { Download } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useTranslations } from "next-intl";

import { AnalyticsSkeleton } from "@/components/features/analytics/analytics-skeleton";
import { DistributionChart } from "@/components/features/analytics/distribution-chart";
import { RemovedTable } from "@/components/features/analytics/removed-table";
import { StatsCards } from "@/components/features/analytics/stats-cards";
import { ValidRemovedChart } from "@/components/features/analytics/valid-removed-chart";
import { PipelineTimeline } from "@/components/features/upload/pipeline-timeline";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useAnalytics } from "@/hooks/use-analytics";
import { useApiToken } from "@/hooks/use-api-token";
import { useTaskStatus } from "@/hooks/use-task-status";
import { apiDownload } from "@/lib/api";
import { getCleanedDownloadFilename } from "@/lib/utils";
import { cn } from "@/lib/utils";
import type { RemovalReason } from "@/types/analytics";

export default function AnalyticsPage() {
  const t = useTranslations("analytics");
  const params = useParams<{ locale: string; taskId: string }>();
  const token = useApiToken();
  const { data, isLoading, isError, refetch } = useAnalytics(params.taskId);
  const { data: task } = useTaskStatus(params.taskId);

  const reasonLabels: Record<RemovalReason, string> = {
    junk_pattern: t("reasons.junk_pattern"),
    non_gmail: t("reasons.non_gmail"),
    duplicate: t("reasons.duplicate"),
    invalid_syntax: t("reasons.invalid_syntax"),
    smtp_failed: t("reasons.smtp_failed"),
  };

  const handleDownload = async () => {
    if (!token || !data) {
      return;
    }
    await apiDownload(
      `/api/v1/tasks/${data.task_id}/download`,
      token,
      getCleanedDownloadFilename(data.original_filename),
    );
  };

  if (isLoading) {
    return <AnalyticsSkeleton />;
  }

  if (isError || !data) {
    return (
      <div className="flex flex-col items-start gap-4 rounded-xl border border-border bg-card p-6">
        <p className="text-sm text-muted-foreground">{t("loadError")}</p>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => void refetch()}>
            {t("retry")}
          </Button>
          <Link
            href={`/${params.locale}/history`}
            className={cn(buttonVariants({ variant: "ghost" }))}
          >
            {t("backToHistory")}
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-2">
          <Link
            href={`/${params.locale}/history`}
            className={cn(
              buttonVariants({ variant: "ghost", size: "sm" }),
              "mb-1 -ml-2 w-fit",
            )}
          >
            {t("backToHistory")}
          </Link>
          <h1 className="text-3xl font-bold tracking-tight">{t("title")}</h1>
          <p className="text-muted-foreground">{data.original_filename}</p>
        </div>
        <Button onClick={() => void handleDownload()}>
          <Download className="size-4" />
          {t("download")}
        </Button>
        <Link
          href={`/${params.locale}/campaign/${params.taskId}`}
          className={cn(buttonVariants({ variant: "outline" }))}
        >
          {t("openCampaign")}
        </Link>
      </div>

      {task ? (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">{t("pipelineTitle")}</CardTitle>
          </CardHeader>
          <CardContent>
            <PipelineTimeline
              currentStage={task.pipeline_stage}
              isFailed={task.status === "failed"}
            />
          </CardContent>
        </Card>
      ) : null}

      <StatsCards
        totalLabel={t("stats.total")}
        validLabel={t("stats.valid")}
        removedLabel={t("stats.removed")}
        duplicateLabel={t("stats.duplicates")}
        total={data.total_rows}
        valid={data.valid_count}
        removed={data.removed_count}
        duplicates={data.duplicate_count}
      />

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="rounded-xl border bg-card shadow-sm">
          <CardHeader>
            <CardTitle className="text-xl font-semibold">{t("validRemovedChart")}</CardTitle>
          </CardHeader>
          <CardContent>
            <ValidRemovedChart
              valid={data.valid_count}
              removed={data.removed_count}
              validLabel={t("stats.valid")}
              removedLabel={t("stats.removed")}
            />
          </CardContent>
        </Card>

        <Card className="rounded-xl border bg-card shadow-sm">
          <CardHeader>
            <CardTitle className="text-xl font-semibold">{t("distributionChart")}</CardTitle>
          </CardHeader>
          <CardContent>
            <DistributionChart distribution={data.distribution} />
          </CardContent>
        </Card>
      </div>

      <Card className="rounded-xl border bg-card shadow-sm">
        <CardHeader>
          <CardTitle className="text-xl font-semibold">{t("removedTable")}</CardTitle>
        </CardHeader>
        <CardContent>
          <RemovedTable
            rows={data.removed_leads}
            nameLabel={t("table.name")}
            emailLabel={t("table.email")}
            reasonLabel={t("table.reason")}
            reasonLabels={reasonLabels}
            emptyLabel={t("table.empty")}
          />
        </CardContent>
      </Card>
    </div>
  );
}
