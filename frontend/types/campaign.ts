export interface AssigneeProfile {
  id: string;
  name: string;
  email: string;
  gmail_connected: boolean;
  created_at: string;
}

export interface MessageTemplate {
  id: string;
  name: string;
  subject: string;
  body_html: string;
  body_text: string;
  created_at: string;
}

export type CampaignMode = "per_assignee" | "single_sender";

export type CampaignStatus =
  | "draft"
  | "queued"
  | "sending"
  | "sent"
  | "partial_failure"
  | "failed";

export interface Campaign {
  id: string;
  task_id: string;
  mode: CampaignMode;
  sender_assignee_id: string | null;
  template_id: string | null;
  subject: string;
  body_html: string;
  body_text: string;
  status: CampaignStatus;
  stats: { sent?: number; failed?: number } | null;
  gmail_draft_ids: string[] | null;
  created_at: string;
  completed_at: string | null;
}

export interface CampaignLog {
  id: string;
  recipient_email: string;
  assignee_name: string | null;
  status: string;
  error: string | null;
  batch_index: number;
  created_at: string;
}

export interface AssigneeInput {
  name: string;
  email: string;
}
