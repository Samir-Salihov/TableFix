"use client";

import { useLocale } from "next-intl";
import { useMemo } from "react";
import {
  Area,
  Bar,
  CartesianGrid,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { cn } from "@/lib/utils";
import type { DailyStat } from "@/types/admin";

interface DailyTrendChartProps {
  data: DailyStat[];
  tablesLabel: string;
  leadsLabel: string;
  removedLabel: string;
  peakDayLabel: string;
  avgLeadsLabel: string;
  avgTablesLabel: string;
  totalRemovedLabel: string;
}

const CHART_COLORS = {
  tables: "hsl(25 35% 52%)",
  leads: "hsl(142 38% 42%)",
  removed: "hsl(0 62% 55%)",
  grid: "hsl(20 6% 16%)",
  axis: "hsl(25 5% 55%)",
  tooltipBg: "hsl(15 8% 10%)",
  tooltipBorder: "hsl(20 6% 16%)",
  tooltipText: "hsl(30 5% 90%)",
};

interface ChartPoint {
  date: string;
  label: string;
  tables: number;
  leads: number;
  removed: number;
}

interface TooltipPayloadItem {
  color?: string;
  name?: string;
  value?: number;
}

interface TrendTooltipProps {
  active?: boolean;
  payload?: TooltipPayloadItem[];
  label?: string;
}

const formatDate = (date: string, locale: string): string =>
  new Date(`${date}T12:00:00`).toLocaleDateString(locale, {
    day: "numeric",
    month: "short",
  });

const formatNumber = (value: number, locale: string): string =>
  new Intl.NumberFormat(locale).format(value);

const TrendTooltip = ({ active, payload, label }: TrendTooltipProps) => {
  if (!active || !payload?.length) {
    return null;
  }

  return (
    <div
      className="rounded-xl border px-3 py-2.5 shadow-lg"
      style={{
        background: CHART_COLORS.tooltipBg,
        borderColor: CHART_COLORS.tooltipBorder,
        color: CHART_COLORS.tooltipText,
      }}
    >
      <p className="mb-2 text-xs font-medium text-muted-foreground">{label}</p>
      <div className="space-y-1.5">
        {payload.map((entry) => (
          <div key={entry.name} className="flex items-center justify-between gap-6 text-sm">
            <span className="flex items-center gap-2">
              <span
                className="size-2 rounded-full"
                style={{ background: entry.color }}
              />
              {entry.name}
            </span>
            <span className="font-mono font-medium tabular-nums">
              {entry.value?.toLocaleString()}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
};

interface PeriodSummaryProps {
  peakDayLabel: string;
  avgLeadsLabel: string;
  avgTablesLabel: string;
  totalRemovedLabel: string;
  peakDay: string;
  peakLeads: number;
  avgLeads: number;
  avgTables: number;
  totalRemoved: number;
  locale: string;
}

const PeriodSummary = ({
  peakDayLabel,
  avgLeadsLabel,
  avgTablesLabel,
  totalRemovedLabel,
  peakDay,
  peakLeads,
  avgLeads,
  avgTables,
  totalRemoved,
  locale,
}: PeriodSummaryProps) => {
  const items = [
    {
      label: peakDayLabel,
      value: peakLeads > 0 ? `${formatDate(peakDay, locale)} · ${formatNumber(peakLeads, locale)}` : "—",
      accent: "from-emerald-500/10 to-transparent",
    },
    {
      label: avgLeadsLabel,
      value: formatNumber(avgLeads, locale),
      accent: "from-emerald-500/8 to-transparent",
    },
    {
      label: avgTablesLabel,
      value: formatNumber(avgTables, locale),
      accent: "from-amber-500/10 to-transparent",
    },
    {
      label: totalRemovedLabel,
      value: formatNumber(totalRemoved, locale),
      accent: "from-red-500/10 to-transparent",
    },
  ];

  return (
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      {items.map((item) => (
        <div
          key={item.label}
          className={cn(
            "rounded-lg border border-border/60 bg-gradient-to-br p-3",
            item.accent,
          )}
        >
          <p className="text-xs text-muted-foreground">{item.label}</p>
          <p className="mt-1 font-mono text-lg font-semibold tracking-tight tabular-nums">
            {item.value}
          </p>
        </div>
      ))}
    </div>
  );
};

interface ChartLegendProps {
  items: { key: string; label: string; color: string; type: "bar" | "area" | "line" }[];
}

const ChartLegend = ({ items }: ChartLegendProps) => (
  <div className="flex flex-wrap items-center justify-center gap-5 pt-2">
    {items.map((item) => (
      <div key={item.key} className="flex items-center gap-2 text-xs text-muted-foreground">
        {item.type === "bar" ? (
          <span className="h-3 w-3 rounded-sm" style={{ background: item.color }} />
        ) : null}
        {item.type === "area" ? (
          <span
            className="h-3 w-5 rounded-sm opacity-80"
            style={{ background: item.color }}
          />
        ) : null}
        {item.type === "line" ? (
          <span className="flex w-5 items-center">
            <span
              className="h-0.5 w-full rounded-full"
              style={{ background: item.color }}
            />
          </span>
        ) : null}
        <span>{item.label}</span>
      </div>
    ))}
  </div>
);

export const DailyTrendChart = ({
  data,
  tablesLabel,
  leadsLabel,
  removedLabel,
  peakDayLabel,
  avgLeadsLabel,
  avgTablesLabel,
  totalRemovedLabel,
}: DailyTrendChartProps) => {
  const locale = useLocale();

  const chartData = useMemo<ChartPoint[]>(
    () =>
      data.map((item) => ({
        date: item.date,
        label: formatDate(item.date, locale),
        tables: item.tables_processed,
        leads: item.leads_cleaned,
        removed: item.removed_count,
      })),
    [data, locale],
  );

  const summary = useMemo(() => {
    if (chartData.length === 0) {
      return {
        peakDay: "",
        peakLeads: 0,
        avgLeads: 0,
        avgTables: 0,
        totalRemoved: 0,
      };
    }

    const peak = chartData.reduce((best, row) =>
      row.leads > best.leads ? row : best,
    );
    const totalLeads = chartData.reduce((sum, row) => sum + row.leads, 0);
    const totalTables = chartData.reduce((sum, row) => sum + row.tables, 0);
    const totalRemoved = chartData.reduce((sum, row) => sum + row.removed, 0);

    return {
      peakDay: peak.date,
      peakLeads: peak.leads,
      avgLeads: Math.round(totalLeads / chartData.length),
      avgTables: Math.round((totalTables / chartData.length) * 10) / 10,
      totalRemoved,
    };
  }, [chartData]);

  if (chartData.length === 0) {
    return null;
  }

  const legendItems = [
    { key: "tables", label: tablesLabel, color: CHART_COLORS.tables, type: "bar" as const },
    { key: "leads", label: leadsLabel, color: CHART_COLORS.leads, type: "area" as const },
    { key: "removed", label: removedLabel, color: CHART_COLORS.removed, type: "line" as const },
  ];

  return (
    <div className="space-y-6">
      <PeriodSummary
        peakDayLabel={peakDayLabel}
        avgLeadsLabel={avgLeadsLabel}
        avgTablesLabel={avgTablesLabel}
        totalRemovedLabel={totalRemovedLabel}
        locale={locale}
        {...summary}
      />

      <div className="h-[360px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart
            data={chartData}
            margin={{ top: 8, right: 12, left: 0, bottom: 0 }}
          >
            <defs>
              <linearGradient id="leadsGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={CHART_COLORS.leads} stopOpacity={0.35} />
                <stop offset="100%" stopColor={CHART_COLORS.leads} stopOpacity={0.02} />
              </linearGradient>
            </defs>

            <CartesianGrid
              stroke={CHART_COLORS.grid}
              strokeDasharray="3 3"
              vertical={false}
            />
            <XAxis
              dataKey="label"
              tick={{ fill: CHART_COLORS.axis, fontSize: 11 }}
              axisLine={false}
              tickLine={false}
              interval="preserveStartEnd"
              minTickGap={24}
            />
            <YAxis
              yAxisId="tables"
              allowDecimals={false}
              tick={{ fill: CHART_COLORS.axis, fontSize: 11 }}
              axisLine={false}
              tickLine={false}
              width={36}
            />
            <YAxis
              yAxisId="leads"
              orientation="right"
              allowDecimals={false}
              tick={{ fill: CHART_COLORS.axis, fontSize: 11 }}
              axisLine={false}
              tickLine={false}
              width={44}
            />
            <Tooltip
              content={<TrendTooltip />}
              cursor={{ stroke: CHART_COLORS.grid, strokeWidth: 1 }}
            />
            <Bar
              yAxisId="tables"
              dataKey="tables"
              name={tablesLabel}
              fill={CHART_COLORS.tables}
              radius={[4, 4, 0, 0]}
              barSize={10}
              opacity={0.85}
            />
            <Area
              yAxisId="leads"
              type="monotone"
              dataKey="leads"
              name={leadsLabel}
              stroke={CHART_COLORS.leads}
              strokeWidth={2.5}
              fill="url(#leadsGradient)"
              dot={false}
              activeDot={{ r: 4, strokeWidth: 0 }}
            />
            <Line
              yAxisId="leads"
              type="monotone"
              dataKey="removed"
              name={removedLabel}
              stroke={CHART_COLORS.removed}
              strokeWidth={2}
              strokeDasharray="6 4"
              dot={false}
              activeDot={{ r: 3, strokeWidth: 0 }}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>

      <ChartLegend items={legendItems} />
    </div>
  );
};
