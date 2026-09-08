import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { TaskStatus } from "@/types/task";

interface TaskStatusBadgeProps {
  status: TaskStatus;
  label: string;
}

const statusStyles: Record<TaskStatus, string> = {
  pending: "bg-yellow-500/15 text-yellow-500",
  processing: "bg-yellow-500/15 text-yellow-500",
  completed: "bg-green-500/15 text-green-500",
  failed: "bg-red-500/15 text-red-500",
};

export const TaskStatusBadge = ({ status, label }: TaskStatusBadgeProps) => {
  return (
    <Badge
      variant="outline"
      className={cn("rounded-full border-transparent", statusStyles[status])}
    >
      {label}
    </Badge>
  );
};
