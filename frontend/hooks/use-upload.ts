"use client";

import { useMutation } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { notify } from "@/lib/toast";

import { useApiToken } from "@/hooks/use-api-token";
import { ApiError, apiPost, apiUpload } from "@/lib/api";
import type { AssigneeInput } from "@/types/campaign";
import type { FormatConfig } from "@/types/format";
import type { Task } from "@/types/task";

interface ProcessTableInput {
  file: File;
  assignees: AssigneeInput[];
  locale: string;
  templateId?: string;
  formatConfig?: FormatConfig;
  onTaskCreated: (taskId: string) => void;
  waitForCompletion: (taskId: string) => Promise<Task>;
}

export const useUploadMutation = () => {
  const token = useApiToken();
  const router = useRouter();
  const t = useTranslations("toasts");

  return useMutation({
    mutationFn: async ({
      file,
      assignees,
      locale,
      templateId,
      formatConfig,
      onTaskCreated,
      waitForCompletion,
    }: ProcessTableInput) => {
      if (!token) {
        throw new Error("Not authenticated");
      }

      const extraFields: Record<string, string> = {};
      if (templateId) {
        extraFields.template_id = templateId;
      }
      if (formatConfig) {
        extraFields.format_config = JSON.stringify(formatConfig);
      }

      const task = await apiUpload<Task>(
        "/api/v1/tasks/upload",
        file,
        token,
        Object.keys(extraFields).length > 0 ? extraFields : undefined,
      );
      onTaskCreated(task.id);

      const completedTask = await waitForCompletion(task.id);

      if (completedTask.status === "failed") {
        throw new Error(completedTask.error_message ?? "Processing failed");
      }

      await apiPost<Task>(
        `/api/v1/tasks/${task.id}/distribute`,
        {
          assignees: assignees.map((item) => item.name),
          assignee_details: assignees,
        },
        token,
      );

      return { taskId: task.id, locale };
    },
    onSuccess: ({ taskId, locale }) => {
      notify.success(t("uploadSuccess"), "upload");
      router.push(`/${locale}/campaign/${taskId}`);
    },
    onError: (error: unknown) => {
      if (error instanceof ApiError) {
        notify.error(error.message, "upload");
        return;
      }
      if (error instanceof Error) {
        notify.error(error.message, "upload");
        return;
      }
      notify.error(t("uploadFailed"), "upload");
    },
  });
};
