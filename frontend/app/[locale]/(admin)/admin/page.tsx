"use client";

import { useTranslations } from "next-intl";

import { UserSignupChart } from "@/components/features/admin/user-signup-chart";
import { UserStatsCards } from "@/components/features/admin/user-stats-cards";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useAdminAnalytics } from "@/hooks/use-admin-analytics";

export default function AdminDashboardPage() {
  const t = useTranslations("admin.overview");
  const { data, isLoading, isError, refetch } = useAdminAnalytics();

  return (
    <div className="space-y-8">
      <div className="space-y-2">
        <h1 className="text-3xl font-bold tracking-tight">{t("title")}</h1>
        <p className="text-muted-foreground">{t("subtitle")}</p>
      </div>

      {isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <Skeleton className="h-28 w-full" />
          <Skeleton className="h-28 w-full" />
          <Skeleton className="h-28 w-full" />
          <Skeleton className="h-28 w-full" />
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

      {!isLoading && !isError && data ? (
        <>
          <UserStatsCards
            totalLabel={t("stats.totalUsers")}
            activeLabel={t("stats.activeUsers")}
            pendingLabel={t("stats.pendingUsers")}
            newLabel={t("stats.newUsers")}
            totalUsers={data.total_users}
            activeUsers7d={data.active_users_7d}
            pendingUsers={data.pending_users}
            newUsers30d={data.new_users_30d}
          />

          <Card className="rounded-xl border bg-card shadow-sm">
            <CardHeader>
              <CardTitle className="text-xl font-semibold">{t("signupChartTitle")}</CardTitle>
            </CardHeader>
            <CardContent>
              {data.daily_user_signups.length > 0 ? (
                <UserSignupChart data={data.daily_user_signups} label={t("signupLabel")} />
              ) : (
                <p className="text-sm text-muted-foreground">{t("empty")}</p>
              )}
            </CardContent>
          </Card>
        </>
      ) : null}
    </div>
  );
}
