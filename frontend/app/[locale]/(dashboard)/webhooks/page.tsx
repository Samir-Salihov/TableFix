"use client";

import { useTranslations } from "next-intl";

import { WebhookForm } from "@/components/features/webhooks/webhook-form";
import { WebhookList } from "@/components/features/webhooks/webhook-list";
import { WebhookLogsTable } from "@/components/features/webhooks/webhook-logs-table";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useWebhookMutations, useWebhooks } from "@/hooks/use-webhooks";

export default function WebhooksPage() {
  const t = useTranslations("webhooks");
  const { data: webhooks, isLoading, isError, refetch } = useWebhooks();
  const { createMutation, deleteMutation, testMutation } = useWebhookMutations();

  const allLogs = (webhooks ?? [])
    .flatMap((webhook) => webhook.logs)
    .sort(
      (a, b) =>
        new Date(b.created_at).getTime() - new Date(a.created_at).getTime(),
    );

  return (
    <div className="space-y-8">
      <div className="space-y-2">
        <h1 className="text-3xl font-bold tracking-tight">{t("title")}</h1>
        <p className="text-muted-foreground">{t("subtitle")}</p>
      </div>

      <Card className="rounded-xl border bg-card shadow-sm">
        <CardHeader>
          <CardTitle className="text-xl font-semibold">{t("addTitle")}</CardTitle>
        </CardHeader>
        <CardContent>
          <WebhookForm
            isSubmitting={createMutation.isPending}
            onSubmit={(data) => createMutation.mutate(data)}
          />
        </CardContent>
      </Card>

      <Card className="rounded-xl border bg-card shadow-sm">
        <CardHeader>
          <CardTitle className="text-xl font-semibold">{t("listTitle")}</CardTitle>
        </CardHeader>
        <CardContent>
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

          {!isLoading && !isError ? (
            <WebhookList
              webhooks={webhooks ?? []}
              onDelete={(id) => deleteMutation.mutate(id)}
              onTest={(id) => testMutation.mutate(id)}
              isDeleting={deleteMutation.isPending}
              isTesting={testMutation.isPending}
            />
          ) : null}
        </CardContent>
      </Card>

      <Card className="rounded-xl border bg-card shadow-sm">
        <CardHeader>
          <CardTitle className="text-xl font-semibold">{t("logs.title")}</CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? <Skeleton className="h-32 w-full" /> : null}
          {!isLoading && !isError ? <WebhookLogsTable logs={allLogs} /> : null}
        </CardContent>
      </Card>
    </div>
  );
}
