"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import type { AssigneeDistribution } from "@/types/analytics";

interface DistributionChartProps {
  distribution: AssigneeDistribution[];
}

const BAR_COLOR = "hsl(25 30% 55%)";

export const DistributionChart = ({ distribution }: DistributionChartProps) => {
  if (distribution.length === 0) {
    return (
      <p className="flex h-[280px] items-center justify-center text-sm text-muted-foreground">
        —
      </p>
    );
  }

  return (
    <ResponsiveContainer width="100%" height={280}>
      <BarChart data={distribution} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
        <CartesianGrid stroke="hsl(20 6% 16%)" strokeDasharray="3 3" vertical={false} />
        <XAxis
          dataKey="name"
          tick={{ fill: "hsl(25 5% 55%)", fontSize: 12 }}
          axisLine={false}
          tickLine={false}
        />
        <YAxis
          allowDecimals={false}
          tick={{ fill: "hsl(25 5% 55%)", fontSize: 12 }}
          axisLine={false}
          tickLine={false}
        />
        <Tooltip
          cursor={{ fill: "hsl(20 6% 18%)" }}
          contentStyle={{
            background: "hsl(15 8% 10%)",
            border: "1px solid hsl(20 6% 16%)",
            borderRadius: "0.75rem",
            color: "hsl(30 5% 90%)",
          }}
        />
        <Bar dataKey="count" fill={BAR_COLOR} radius={[6, 6, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );
};
