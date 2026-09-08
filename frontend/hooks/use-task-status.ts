"use client";

import { useQuery } from "@tanstack/react-query";

import { useApiToken } from "@/hooks/use-api-token";
import { apiGet } from "@/lib/api";
import type { Task, TaskStatus } from "@/types/task";

const ACTIVE_STATUSES: TaskStatus[] = ["pending", "processing"];

export const useTaskStatus = (taskId: string | null) => {
  const token = useApiToken();

  return useQuery({
    queryKey: ["task", taskId, token],
    queryFn: () => apiGet<Task>(`/api/v1/tasks/${taskId}`, token),
    enabled: Boolean(taskId && token),
    refetchInterval: (query) => {
      const status = query.state.data?.status;
      if (status && ACTIVE_STATUSES.includes(status)) {
        return 2000;
      }
      return false;
    },
  });
};
