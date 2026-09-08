export type WebhookEvent = "task.completed" | "task.failed";

export interface WebhookLog {
  id: string;
  webhook_config_id: string;
  event: string;
  payload: Record<string, unknown>;
  status_code: number | null;
  attempt: number;
  created_at: string;
}

export interface WebhookConfig {
  id: string;
  url: string;
  events: WebhookEvent[];
  is_active: boolean;
  created_at: string;
  logs: WebhookLog[];
}

export interface WebhookListMeta {
  total: number;
}
