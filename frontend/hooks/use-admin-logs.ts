"use client";

import { useQuery } from "@tanstack/react-query";

import { useApiToken } from "@/hooks/use-api-token";
import { apiGetList } from "@/lib/api";
import type { LogType, SystemLog, SystemLogListMeta } from "@/types/admin";

interface LogFilters {
  logType: string;
  dateFrom: string;
  dateTo: string;
}

export const useAdminLogs = ({ logType, dateFrom, dateTo }: LogFilters) => {
  const token = useApiToken();

  return useQuery({
    queryKey: ["admin-logs", token, logType, dateFrom, dateTo],
    queryFn: () =>
      apiGetList<{ items: SystemLog[] }, SystemLogListMeta>(
        "/api/v1/admin/logs",
        token,
        {
          log_type: logType || undefined,
          date_from: dateFrom || undefined,
          date_to: dateTo || undefined,
          page: "1",
          per_page: "100",
        },
      ),
    enabled: Boolean(token),
  });
};
