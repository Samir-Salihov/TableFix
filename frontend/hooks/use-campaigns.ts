"use client";

import { useQuery } from "@tanstack/react-query";

import { useApiToken } from "@/hooks/use-api-token";
import { apiGet } from "@/lib/api";
import type { AssigneeProfile, Campaign, MessageTemplate } from "@/types/campaign";

export const useAssigneeProfiles = () => {
  const token = useApiToken();

  return useQuery({
    queryKey: ["assignee-profiles", token],
    queryFn: () => apiGet<AssigneeProfile[]>("/api/v1/assignees", token),
    enabled: Boolean(token),
  });
};

export const useMessageTemplates = () => {
  const token = useApiToken();

  return useQuery({
    queryKey: ["message-templates", token],
    queryFn: () => apiGet<MessageTemplate[]>("/api/v1/message-templates", token),
    enabled: Boolean(token),
  });
};

export const useCampaignByTask = (taskId: string | null) => {
  const token = useApiToken();

  return useQuery({
    queryKey: ["campaign", taskId, token],
    queryFn: () => apiGet<Campaign | null>(`/api/v1/campaigns/task/${taskId}`, token),
    enabled: Boolean(token && taskId),
    refetchInterval: (query) => {
      const status = query.state.data?.status;
      if (status === "sending" || status === "queued") {
        return 2000;
      }
      return false;
    },
  });
};
