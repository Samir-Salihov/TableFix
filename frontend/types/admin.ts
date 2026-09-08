import type { ApprovalStatus, UserRole } from "@/types/user";

export interface AdminUser {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  is_blocked: boolean;
  approval_status: ApprovalStatus;
  onboarding_completed: boolean;
  created_at: string;
  last_login_at: string | null;
  task_count: number;
  has_stored_password: boolean;
}

export interface AdminUserListMeta {
  total: number;
  page: number;
  per_page: number;
}

export interface DailyStat {
  date: string;
  tables_processed: number;
  leads_cleaned: number;
  removed_count: number;
}

export interface UserDailyStat {
  date: string;
  signups: number;
}

export interface GlobalAnalytics {
  total_tables: number;
  total_leads_cleaned: number;
  junk_rate_percent: number;
  daily_stats: DailyStat[];
  total_users: number;
  active_users_7d: number;
  pending_users: number;
  new_users_30d: number;
  daily_user_signups: UserDailyStat[];
}

export type LogType = "auth" | "processing";
export type LogLevel = "info" | "warning" | "error";

export interface SystemLog {
  id: string;
  log_type: LogType;
  level: LogLevel;
  message: string;
  user_id: string | null;
  metadata: Record<string, unknown> | null;
  created_at: string;
}

export interface SystemLogListMeta {
  total: number;
  page: number;
  per_page: number;
}

export interface ValidationSettings {
  smtp_enabled: boolean;
  junk_words: string[];
  updated_at: string;
}
