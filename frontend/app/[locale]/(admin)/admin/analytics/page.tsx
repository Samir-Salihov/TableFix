"use client";

import { TrendingUp } from "lucide-react";
import { useTranslations } from "next-intl";

import { DailyTrendChart } from "@/components/features/admin/daily-trend-chart";
import { GlobalStatsCards } from "@/components/features/admin/global-stats-cards";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useAdminAnalytics } from "@/hooks/use-admin-analytics";

export default function AdminAnalyticsPage() {
  const t = useTranslations("admin.analytics");
  const { data, isLoading, isError, refetch } = useAdminAnalytics();

  return (
    <div className="space-y-8">
      <div className="space-y-2">
        <h1 className="text-3xl font-bold tracking-tight">{t("title")}</h1>
        <p className="text-muted-foreground">{t("subtitle")}</p>
      </div>

      {isLoading ? (
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-3">
            <Skeleton className="h-28 w-full" />
            <Skeleton className="h-28 w-full" />
            <Skeleton className="h-28 w-full" />
          </div>
          <Skeleton className="h-[480px] w-full rounded-xl" />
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
          <GlobalStatsCards
            tablesLabel={t("stats.tables")}
            leadsLabel={t("stats.leads")}
            junkRateLabel={t("stats.junkRate")}
            totalTables={data.total_tables}
            totalLeads={data.total_leads_cleaned}
            junkRate={data.junk_rate_percent}
          />

          <Card className="overflow-hidden rounded-xl border bg-card shadow-sm">
            <CardHeader className="border-b border-border/60 bg-muted/20 pb-4">
              <div className="flex items-start gap-3">
                <div className="flex size-10 items-center justify-center rounded-lg border border-border/60 bg-background text-primary">
                  <TrendingUp className="size-5" />
                </div>
                <div className="space-y-1">
                  <CardTitle className="text-xl font-semibold">{t("chartTitle")}</CardTitle>
                  <CardDescription>{t("chartSubtitle")}</CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent className="pt-6">
              {data.daily_stats.length > 0 ? (
                <DailyTrendChart
                  data={data.daily_stats}
                  tablesLabel={t("chart.tables")}
                  leadsLabel={t("chart.leads")}
                  removedLabel={t("chart.removed")}
                  peakDayLabel={t("chart.peakDay")}
                  avgLeadsLabel={t("chart.avgLeads")}
                  avgTablesLabel={t("chart.avgTables")}
                  totalRemovedLabel={t("chart.totalRemoved")}
                />
              ) : (
                <p className="py-16 text-center text-sm text-muted-foreground">{t("empty")}</p>
              )}
            </CardContent>
          </Card>
        </>
      ) : null}
    </div>
  );
}
