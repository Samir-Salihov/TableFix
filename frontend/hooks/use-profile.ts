"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";

import { useApiToken } from "@/hooks/use-api-token";
import { ApiError, apiGet, apiPut, apiUpload } from "@/lib/api";
import type { AccentColor } from "@/lib/accent-colors";
import { notify } from "@/lib/toast";
import type { User } from "@/types/user";

export interface ProfileUpdateInput {
  name?: string;
  avatar_url?: string | null;
  locale?: "ru" | "en";
  accent_color?: AccentColor;
  onboarding_completed?: boolean;
}

export const useProfile = () => {
  const token = useApiToken();

  return useQuery({
    queryKey: ["profile", token],
    queryFn: () => apiGet<User>("/api/v1/auth/me", token),
    enabled: Boolean(token),
  });
};

export const useUpdateProfile = () => {
  const token = useApiToken();
  const queryClient = useQueryClient();
  const t = useTranslations("toasts");

  return useMutation({
    mutationFn: (body: ProfileUpdateInput) => {
      if (!token) {
        throw new Error("Not authenticated");
      }
      return apiPut<User>("/api/v1/users/me", body, token);
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["profile"] });
    },
    onError: (error: unknown) => {
      if (error instanceof ApiError) {
        notify.error(error.message, "profile");
        return;
      }
      notify.error(t("settingsFailed"), "profile");
    },
  });
};

export const useUploadAvatar = () => {
  const token = useApiToken();
  const queryClient = useQueryClient();
  const t = useTranslations("toasts");

  return useMutation({
    mutationFn: (file: File) => {
      if (!token) {
        throw new Error("Not authenticated");
      }
      return apiUpload<User>("/api/v1/users/me/avatar", file, token);
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["profile"] });
    },
    onError: (error: unknown) => {
      if (error instanceof ApiError) {
        notify.error(error.message, "profile");
        return;
      }
      notify.error(t("settingsFailed"), "profile");
    },
  });
};
