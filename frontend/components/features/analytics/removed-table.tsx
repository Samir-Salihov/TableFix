import { ReasonBadge } from "@/components/features/analytics/reason-badge";
import type { RemovedLead, RemovalReason } from "@/types/analytics";

interface RemovedTableProps {
  rows: RemovedLead[];
  nameLabel: string;
  emailLabel: string;
  reasonLabel: string;
  reasonLabels: Record<RemovalReason, string>;
  emptyLabel: string;
}

export const RemovedTable = ({
  rows,
  nameLabel,
  emailLabel,
  reasonLabel,
  reasonLabels,
  emptyLabel,
}: RemovedTableProps) => {
  if (rows.length === 0) {
    return (
      <p className="py-8 text-center text-sm text-muted-foreground">{emptyLabel}</p>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[640px] text-sm">
        <thead>
          <tr className="border-b border-border text-left text-muted-foreground">
            <th className="sticky top-0 bg-card px-3 py-3 font-medium">{nameLabel}</th>
            <th className="sticky top-0 bg-card px-3 py-3 font-medium">{emailLabel}</th>
            <th className="sticky top-0 bg-card px-3 py-3 font-medium">{reasonLabel}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row, index) => (
            <tr
              key={`${row.email}-${index}`}
              className="border-b border-border/60 even:bg-muted/20"
            >
              <td className="px-3 py-3">{row.full_name}</td>
              <td className="px-3 py-3 font-mono text-sm">{row.email}</td>
              <td className="px-3 py-3">
                <ReasonBadge reason={row.reason} label={reasonLabels[row.reason]} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};
