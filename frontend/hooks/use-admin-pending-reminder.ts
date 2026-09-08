"use client";

import { useEffect, useRef } from "react";
import { useTranslations } from "next-intl";
import { useSession } from "next-auth/react";

import { useAdminPendingCount } from "@/hooks/use-admin-users";
import { notify } from "@/lib/toast";

const REMINDER_KEY = "tablefix-admin-pending-reminder";
const ONE_HOUR_MS = 60 * 60 * 1000;

export const useAdminPendingReminder = () => {
  const { data: session } = useSession();
  const { data: pendingCount = 0 } = useAdminPendingCount();
  const t = useTranslations("admin.users");
  const notifiedRef = useRef(false);

  useEffect(() => {
    if (session?.user?.role !== "admin" || pendingCount <= 0) {
      return;
    }

    const lastNotified = Number(sessionStorage.getItem(REMINDER_KEY) || "0");
    const now = Date.now();

    if (now - lastNotified < ONE_HOUR_MS) {
      return;
    }

    if (notifiedRef.current) {
      return;
    }

    notifiedRef.current = true;
    sessionStorage.setItem(REMINDER_KEY, String(now));
    notify.error(t("pendingReminder", { count: pendingCount }), "admin");
  }, [pendingCount, session?.user?.role, t]);
};
