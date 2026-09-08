"use client";

import { useQuery } from "@tanstack/react-query";

import { useApiToken } from "@/hooks/use-api-token";
import { apiGet } from "@/lib/api";
import type { TaskAnalytics } from "@/types/analytics";

export const useAnalytics = (taskId: string) => {
  const token = useApiToken();

  return useQuery({
    queryKey: ["analytics", taskId, token],
    queryFn: () => apiGet<TaskAnalytics>(`/api/v1/tasks/${taskId}/analytics`, token),
    enabled: Boolean(taskId && token),
  });
};
