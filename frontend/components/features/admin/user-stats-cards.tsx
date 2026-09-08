interface UserStatsCardsProps {
  totalLabel: string;
  activeLabel: string;
  pendingLabel: string;
  newLabel: string;
  totalUsers: number;
  activeUsers7d: number;
  pendingUsers: number;
  newUsers30d: number;
}

export const UserStatsCards = ({
  totalLabel,
  activeLabel,
  pendingLabel,
  newLabel,
  totalUsers,
  activeUsers7d,
  pendingUsers,
  newUsers30d,
}: UserStatsCardsProps) => (
  <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
    {[
      { label: totalLabel, value: totalUsers },
      { label: activeLabel, value: activeUsers7d },
      { label: pendingLabel, value: pendingUsers },
      { label: newLabel, value: newUsers30d },
    ].map((item) => (
      <div
        key={item.label}
        className="rounded-xl border border-border bg-card p-5 shadow-sm"
      >
        <p className="text-sm text-muted-foreground">{item.label}</p>
        <p className="mt-2 text-3xl font-bold tracking-tight">{item.value}</p>
      </div>
    ))}
  </div>
);
