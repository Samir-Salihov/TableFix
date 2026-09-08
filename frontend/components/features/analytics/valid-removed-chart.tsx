"use client";

import {
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
} from "recharts";

interface ValidRemovedChartProps {
  valid: number;
  removed: number;
  validLabel: string;
  removedLabel: string;
}

const CHART_COLORS = {
  valid: "hsl(142 35% 42%)",
  removed: "hsl(0 65% 52%)",
};

export const ValidRemovedChart = ({
  valid,
  removed,
  validLabel,
  removedLabel,
}: ValidRemovedChartProps) => {
  const data = [
    { name: validLabel, value: valid, key: "valid" },
    { name: removedLabel, value: removed, key: "removed" },
  ].filter((item) => item.value > 0);

  if (data.length === 0) {
    return (
      <p className="flex h-[280px] items-center justify-center text-sm text-muted-foreground">
        —
      </p>
    );
  }

  return (
    <ResponsiveContainer width="100%" height={280}>
      <PieChart>
        <Pie
          data={data}
          dataKey="value"
          nameKey="name"
          cx="50%"
          cy="50%"
          innerRadius={70}
          outerRadius={105}
          paddingAngle={2}
        >
          {data.map((entry) => (
            <Cell
              key={entry.key}
              fill={CHART_COLORS[entry.key as keyof typeof CHART_COLORS]}
            />
          ))}
        </Pie>
        <Tooltip
          contentStyle={{
            background: "hsl(15 8% 10%)",
            border: "1px solid hsl(20 6% 16%)",
            borderRadius: "0.75rem",
            color: "hsl(30 5% 90%)",
          }}
        />
      </PieChart>
    </ResponsiveContainer>
  );
};
