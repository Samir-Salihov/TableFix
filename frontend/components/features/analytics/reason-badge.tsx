import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { RemovalReason } from "@/types/analytics";

interface ReasonBadgeProps {
  reason: RemovalReason;
  label: string;
}

const reasonStyles: Record<RemovalReason, string> = {
  junk_pattern: "bg-red-500/15 text-red-500 border-transparent",
  non_gmail: "bg-orange-500/15 text-orange-500 border-transparent",
  duplicate: "bg-yellow-500/15 text-yellow-600 border-transparent",
  invalid_syntax: "bg-muted text-muted-foreground border-transparent",
  smtp_failed: "bg-muted text-muted-foreground border-transparent",
};

export const ReasonBadge = ({ reason, label }: ReasonBadgeProps) => {
  return (
    <Badge
      variant="outline"
      className={cn("rounded-full", reasonStyles[reason])}
    >
      {label}
    </Badge>
  );
};
