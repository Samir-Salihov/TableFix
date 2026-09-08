"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { notify } from "@/lib/toast";

import { useApiToken } from "@/hooks/use-api-token";
import { ApiError, apiDelete, apiGetList, apiPost } from "@/lib/api";
import type { WebhookConfig, WebhookEvent, WebhookListMeta } from "@/types/webhook";

interface WebhookCreateInput {
  url: string;
  events: WebhookEvent[];
  is_active?: boolean;
}

export const useWebhooks = () => {
  const token = useApiToken();

  return useQuery({
    queryKey: ["webhooks", token],
    queryFn: () =>
      apiGetList<{ items: WebhookConfig[] }, WebhookListMeta>(
        "/api/v1/webhooks",
        token,
      ),
    enabled: Boolean(token),
    select: (response) => response.data.items,
  });
};

export const useWebhookMutations = () => {
  const token = useApiToken();
  const queryClient = useQueryClient();
  const t = useTranslations("toasts");
  const tCommon = useTranslations("common");

  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: ["webhooks"] });
  };

  const createMutation = useMutation({
    mutationFn: (input: WebhookCreateInput) => {
      if (!token) {
        throw new Error("Not authenticated");
      }
      return apiPost<WebhookConfig>("/api/v1/webhooks", input, token);
    },
    onSuccess: () => {
      invalidate();
      notify.success(t("webhookCreated"), "webhooks");
    },
    onError: (error: unknown) => {
      if (error instanceof ApiError) {
        notify.error(error.message, "webhooks");
        return;
      }
      notify.error(tCommon("error"), "webhooks");
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => {
      if (!token) {
        throw new Error("Not authenticated");
      }
      return apiDelete(`/api/v1/webhooks/${id}`, token);
    },
    onSuccess: () => {
      invalidate();
      notify.success(t("webhookDeleted"), "webhooks");
    },
    onError: (error: unknown) => {
      if (error instanceof ApiError) {
        notify.error(error.message, "webhooks");
        return;
      }
      notify.error(tCommon("error"), "webhooks");
    },
  });

  const testMutation = useMutation({
    mutationFn: (id: string) => {
      if (!token) {
        throw new Error("Not authenticated");
      }
      return apiPost<{ status_code: number | null; success: boolean }>(
        `/api/v1/webhooks/${id}/test`,
        {},
        token,
      );
    },
    onSuccess: (result) => {
      invalidate();
      if (result.success) {
        notify.success(t("webhookTestSuccess"), "webhooks");
        return;
      }
      notify.error(t("webhookTestFailed"), "webhooks");
    },
    onError: (error: unknown) => {
      if (error instanceof ApiError) {
        notify.error(error.message, "webhooks");
        return;
      }
      notify.error(t("webhookTestFailed"), "webhooks");
    },
  });

  return { createMutation, deleteMutation, testMutation };
};
