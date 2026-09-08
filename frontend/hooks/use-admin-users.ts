"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";

import { useApiToken } from "@/hooks/use-api-token";
import { ApiError, apiGet, apiGetList, apiPut } from "@/lib/api";
import { notify } from "@/lib/toast";
import type { AdminUser, AdminUserListMeta } from "@/types/admin";
import type { ApprovalStatus, UserRole } from "@/types/user";

export const useAdminUsers = (search: string, status?: ApprovalStatus) => {
  const token = useApiToken();

  return useQuery({
    queryKey: ["admin-users", token, search, status],
    queryFn: () =>
      apiGetList<{ items: AdminUser[] }, AdminUserListMeta>(
        "/api/v1/admin/users",
        token,
        {
          search: search || undefined,
          status,
          page: "1",
          per_page: "100",
        },
      ),
    enabled: Boolean(token),
  });
};

export const useAdminPendingCount = () => {
  const token = useApiToken();

  return useQuery({
    queryKey: ["admin-pending-count", token],
    queryFn: () => apiGet<{ count: number }>("/api/v1/admin/users/pending-count", token),
    enabled: Boolean(token),
    refetchInterval: 60_000,
    select: (data) => data.count,
  });
};

export const useAdminUserMutations = () => {
  const token = useApiToken();
  const queryClient = useQueryClient();
  const t = useTranslations("toasts");
  const tCommon = useTranslations("common");

  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: ["admin-users"] });
    void queryClient.invalidateQueries({ queryKey: ["admin-pending-count"] });
  };

  const roleMutation = useMutation({
    mutationFn: ({ userId, role }: { userId: string; role: UserRole }) => {
      if (!token) throw new Error("Not authenticated");
      return apiPut<AdminUser>(`/api/v1/admin/users/${userId}/role`, { role }, token);
    },
    onSuccess: () => {
      invalidate();
      notify.success(t("roleUpdated"), "admin");
    },
    onError: (error: unknown) => {
      if (error instanceof ApiError) {
        notify.error(error.message, "admin");
        return;
      }
      notify.error(tCommon("error"), "admin");
    },
  });

  const blockMutation = useMutation({
    mutationFn: ({ userId, is_blocked }: { userId: string; is_blocked: boolean }) => {
      if (!token) throw new Error("Not authenticated");
      return apiPut<AdminUser>(
        `/api/v1/admin/users/${userId}/block`,
        { is_blocked },
        token,
      );
    },
    onSuccess: () => {
      invalidate();
      notify.success(t("userUpdated"), "admin");
    },
    onError: (error: unknown) => {
      if (error instanceof ApiError) {
        notify.error(error.message, "admin");
        return;
      }
      notify.error(tCommon("error"), "admin");
    },
  });

  const approveMutation = useMutation({
    mutationFn: (userId: string) => {
      if (!token) throw new Error("Not authenticated");
      return apiPut<AdminUser>(`/api/v1/admin/users/${userId}/approve`, {}, token);
    },
    onSuccess: () => {
      invalidate();
      notify.success(t("userApproved"), "admin");
    },
    onError: (error: unknown) => {
      if (error instanceof ApiError) {
        notify.error(error.message, "admin");
        return;
      }
      notify.error(tCommon("error"), "admin");
    },
  });

  const rejectMutation = useMutation({
    mutationFn: (userId: string) => {
      if (!token) throw new Error("Not authenticated");
      return apiPut<AdminUser>(`/api/v1/admin/users/${userId}/reject`, {}, token);
    },
    onSuccess: () => {
      invalidate();
      notify.success(t("userRejected"), "admin");
    },
    onError: (error: unknown) => {
      if (error instanceof ApiError) {
        notify.error(error.message, "admin");
        return;
      }
      notify.error(tCommon("error"), "admin");
    },
  });

  const fetchPassword = async (userId: string): Promise<string> => {
    if (!token) throw new Error("Not authenticated");
    const data = await apiGet<{ password: string }>(
      `/api/v1/admin/users/${userId}/password`,
      token,
    );
    return data.password;
  };

  return {
    roleMutation,
    blockMutation,
    approveMutation,
    rejectMutation,
    fetchPassword,
  };
};
