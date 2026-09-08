export type RemovalReason =
  | "junk_pattern"
  | "non_gmail"
  | "duplicate"
  | "invalid_syntax"
  | "smtp_failed";

export interface RemovedLead {
  full_name: string;
  email: string;
  reason: RemovalReason;
}

export interface AssigneeDistribution {
  name: string;
  count: number;
}

export interface TaskAnalytics {
  task_id: string;
  original_filename: string;
  total_rows: number;
  valid_count: number;
  removed_count: number;
  duplicate_count: number;
  removed_leads: RemovedLead[];
  distribution: AssigneeDistribution[];
}
