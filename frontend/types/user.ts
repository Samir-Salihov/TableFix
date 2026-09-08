export type UserRole = "user" | "admin";
export type ApprovalStatus = "pending" | "approved" | "rejected";

export interface User {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  locale: string;
  accent_color: string | null;
  avatar_url: string | null;
  approval_status: ApprovalStatus;
  onboarding_completed: boolean;
  created_at: string;
}

export interface ApiResponse<T> {
  data: T;
}

export interface AuthLoginData {
  access_token: string;
  token_type: string;
}

export interface RegisterPendingData {
  user: User;
  message: string;
}

export interface AuthRegisterData {
  user: User;
  access_token: string;
  token_type: string;
}

export interface ApiErrorBody {
  detail: string;
  code: string;
}
