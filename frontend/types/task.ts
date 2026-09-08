export type PipelineStage =
  | "format_review"
  | "validating"
  | "distributing"
  | "ready"
  | "drafting"
  | "sending"
  | "sent"
  | "partial_failure";

export type TaskStatus = "pending" | "processing" | "completed" | "failed";

export interface AssigneeDetail {
  name: string;
  email: string;
}

export interface Task {
  id: string;
  original_filename: string;
  status: TaskStatus;
  pipeline_stage: PipelineStage;
  total_rows: number;
  valid_count: number;
  removed_count: number;
  assignees: string[] | null;
  assignee_details: AssigneeDetail[] | null;
  format_config: Record<string, unknown> | null;
  error_message: string | null;
  created_at: string;
  completed_at: string | null;
}

export interface TaskListMeta {
  total: number;
  page: number;
  per_page: number;
}

export interface TaskListResponse {
  data: {
    items: Task[];
  };
  meta: TaskListMeta;
}
