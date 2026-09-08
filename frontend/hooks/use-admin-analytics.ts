"use client";

import { useQuery } from "@tanstack/react-query";

import { useApiToken } from "@/hooks/use-api-token";
import { apiGet } from "@/lib/api";
import type { GlobalAnalytics } from "@/types/admin";

export const useAdminAnalytics = () => {
  const token = useApiToken();

  return useQuery({
    queryKey: ["admin-analytics", token],
    queryFn: () => apiGet<GlobalAnalytics>("/api/v1/admin/analytics", token, { days: "30" }),
    enabled: Boolean(token),
  });
};
