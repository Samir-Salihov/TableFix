/** Maps backend API error codes to next-intl message keys. */
export const API_ERROR_MESSAGE_KEYS: Record<string, string> = {
  EMAIL_PENDING_APPROVAL: "auth.alreadyPending",
  EMAIL_ALREADY_APPROVED: "auth.alreadyApproved",
  EMAIL_BLOCKED: "auth.emailBlocked",
  USER_PENDING_APPROVAL: "auth.pendingApproval",
  USER_BLOCKED: "auth.accountBlocked",
  INVALID_CREDENTIALS: "auth.invalidCredentials",
  USER_NOT_APPROVED: "auth.pendingApproval",
};

export const getApiErrorMessageKey = (code: string): string | null =>
  API_ERROR_MESSAGE_KEYS[code] ?? null;
