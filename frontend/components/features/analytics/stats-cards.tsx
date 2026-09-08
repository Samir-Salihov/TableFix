import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface StatsCardsProps {
  totalLabel: string;
  validLabel: string;
  removedLabel: string;
  duplicateLabel: string;
  total: number;
  valid: number;
  removed: number;
  duplicates: number;
}

export const StatsCards = ({
  totalLabel,
  validLabel,
  removedLabel,
  duplicateLabel,
  total,
  valid,
  removed,
  duplicates,
}: StatsCardsProps) => {
  const items = [
    { label: totalLabel, value: total },
    { label: validLabel, value: valid },
    { label: removedLabel, value: removed },
    { label: duplicateLabel, value: duplicates },
  ];

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {items.map((item) => (
        <Card key={item.label} className="rounded-xl border bg-card shadow-sm">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              {item.label}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold tracking-tight">{item.value}</p>
          </CardContent>
        </Card>
      ))}
    </div>
  );
};
