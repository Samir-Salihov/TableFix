"use client";

import { useTranslations } from "next-intl";

import { ValidationSettingsForm } from "@/components/features/admin/validation-settings-form";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useAdminSettings, useAdminSettingsMutation } from "@/hooks/use-admin-settings";

export default function AdminSettingsPage() {
  const t = useTranslations("admin.settings");
  const { data, isLoading, isError, refetch } = useAdminSettings();
  const mutation = useAdminSettingsMutation();

  return (
    <div className="space-y-8">
      <div className="space-y-2">
        <h1 className="text-3xl font-bold tracking-tight">{t("title")}</h1>
        <p className="text-muted-foreground">{t("subtitle")}</p>
      </div>

      <Card className="rounded-xl border bg-card shadow-sm">
        <CardHeader>
          <CardTitle className="text-xl font-semibold">{t("formTitle")}</CardTitle>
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
          {!isLoading && !isError && data ? (
            <ValidationSettingsForm
              settings={data}
              isSubmitting={mutation.isPending}
              onSubmit={(body) => mutation.mutate(body)}
            />
          ) : null}
        </CardContent>
      </Card>
    </div>
  );
}
