import { FileSpreadsheet, Filter, Users } from "lucide-react";

import { cn } from "@/lib/utils";

interface GlobalStatsCardsProps {
  tablesLabel: string;
  leadsLabel: string;
  junkRateLabel: string;
  totalTables: number;
  totalLeads: number;
  junkRate: number;
}

const formatNumber = (value: number): string =>
  new Intl.NumberFormat().format(value);

export const GlobalStatsCards = ({
  tablesLabel,
  leadsLabel,
  junkRateLabel,
  totalTables,
  totalLeads,
  junkRate,
}: GlobalStatsCardsProps) => {
  const items = [
    {
      label: tablesLabel,
      value: formatNumber(totalTables),
      icon: FileSpreadsheet,
      accent: "text-amber-600/80 dark:text-amber-400/80",
      ring: "ring-amber-500/15",
      bg: "from-amber-500/8 via-transparent to-transparent",
    },
    {
      label: leadsLabel,
      value: formatNumber(totalLeads),
      icon: Users,
      accent: "text-emerald-600/80 dark:text-emerald-400/80",
      ring: "ring-emerald-500/15",
      bg: "from-emerald-500/8 via-transparent to-transparent",
    },
    {
      label: junkRateLabel,
      value: `${junkRate}%`,
      icon: Filter,
      accent: "text-red-600/80 dark:text-red-400/80",
      ring: "ring-red-500/15",
      bg: "from-red-500/8 via-transparent to-transparent",
    },
  ];

  return (
    <div className="grid gap-4 sm:grid-cols-3">
      {items.map((item) => {
        const Icon = item.icon;
        return (
          <div
            key={item.label}
            className={cn(
              "relative overflow-hidden rounded-xl border border-border bg-card p-5 shadow-sm ring-1 ring-inset",
              item.ring,
            )}
          >
            <div
              className={cn(
                "pointer-events-none absolute inset-0 bg-gradient-to-br",
                item.bg,
              )}
            />
            <div className="relative flex items-start justify-between gap-3">
              <div className="space-y-2">
                <p className="text-sm font-medium text-muted-foreground">{item.label}</p>
                <p className="font-mono text-3xl font-bold tracking-tight tabular-nums">
                  {item.value}
                </p>
              </div>
              <div
                className={cn(
                  "flex size-10 shrink-0 items-center justify-center rounded-lg border border-border/60 bg-background/60",
                  item.accent,
                )}
              >
                <Icon className="size-5" />
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
};
