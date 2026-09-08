"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { notify } from "@/lib/toast";

import { useApiToken } from "@/hooks/use-api-token";
import { ApiError, apiGet, apiPut } from "@/lib/api";
import type { ValidationSettings } from "@/types/admin";

export const useAdminSettings = () => {
  const token = useApiToken();

  return useQuery({
    queryKey: ["admin-settings", token],
    queryFn: () => apiGet<ValidationSettings>("/api/v1/admin/settings", token),
    enabled: Boolean(token),
  });
};

export const useAdminSettingsMutation = () => {
  const token = useApiToken();
  const queryClient = useQueryClient();
  const t = useTranslations("toasts");

  return useMutation({
    mutationFn: (body: { smtp_enabled: boolean; junk_words: string[] }) => {
      if (!token) {
        throw new Error("Not authenticated");
      }
      return apiPut<ValidationSettings>("/api/v1/admin/settings", body, token);
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["admin-settings"] });
      notify.success(t("settingsSaved"), "admin");
    },
    onError: (error: unknown) => {
      if (error instanceof ApiError) {
        notify.error(error.message, "admin");
        return;
      }
      notify.error(t("settingsFailed"), "admin");
    },
  });
};
