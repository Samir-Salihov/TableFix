"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { notify } from "@/lib/toast";

import { useApiToken } from "@/hooks/use-api-token";
import { ApiError, apiDelete, apiGetList, apiPost, apiPut } from "@/lib/api";
import type {
  FilterConfig,
  FilterTemplate,
  TemplateListMeta,
} from "@/types/template";

interface TemplateCreateInput {
  name: string;
  description: string | null;
  config: FilterConfig;
  is_global?: boolean;
}

interface TemplateUpdateInputWithGlobal extends TemplateUpdateInput {
  is_global?: boolean;
}

interface TemplateUpdateInput {
  id: string;
  name?: string;
  description?: string | null;
  config?: FilterConfig;
}

export const useTemplates = () => {
  const token = useApiToken();

  return useQuery({
    queryKey: ["templates", token],
    queryFn: () =>
      apiGetList<{ items: FilterTemplate[] }, TemplateListMeta>(
        "/api/v1/templates",
        token,
      ),
    enabled: Boolean(token),
    select: (response) => response.data.items,
  });
};

export const useTemplateMutations = () => {
  const token = useApiToken();
  const queryClient = useQueryClient();
  const t = useTranslations("toasts");
  const tCommon = useTranslations("common");

  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: ["templates"] });
  };

  const createMutation = useMutation({
    mutationFn: (input: TemplateCreateInput) => {
      if (!token) {
        throw new Error("Not authenticated");
      }
      return apiPost<FilterTemplate>("/api/v1/templates", input, token);
    },
    onSuccess: () => {
      invalidate();
      notify.success(t("templateCreated"), "templates");
    },
    onError: (error: unknown) => {
      if (error instanceof ApiError) {
        notify.error(error.message, "templates");
        return;
      }
      notify.error(tCommon("error"), "templates");
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, ...body }: TemplateUpdateInputWithGlobal) => {
      if (!token) {
        throw new Error("Not authenticated");
      }
      return apiPut<FilterTemplate>(`/api/v1/templates/${id}`, body, token);
    },
    onSuccess: () => {
      invalidate();
      notify.success(t("templateUpdated"), "templates");
    },
    onError: (error: unknown) => {
      if (error instanceof ApiError) {
        notify.error(error.message, "templates");
        return;
      }
      notify.error(tCommon("error"), "templates");
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => {
      if (!token) {
        throw new Error("Not authenticated");
      }
      return apiDelete(`/api/v1/templates/${id}`, token);
    },
    onSuccess: () => {
      invalidate();
      notify.success(t("templateDeleted"), "templates");
    },
    onError: (error: unknown) => {
      if (error instanceof ApiError) {
        notify.error(error.message, "templates");
        return;
      }
      notify.error(tCommon("error"), "templates");
    },
  });

  return { createMutation, updateMutation, deleteMutation };
};
