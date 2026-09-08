"use client";

import { signOut, useSession } from "next-auth/react";
import { useParams } from "next/navigation";
import { useEffect } from "react";

import { isJwtExpired } from "@/lib/jwt";

export const useApiToken = (): string | undefined => {
  const { data: session, status, update } = useSession();
  const params = useParams<{ locale?: string }>();
  const locale = params.locale ?? "ru";

  useEffect(() => {
    if (session?.error === "RefreshAccessTokenError") {
      void signOut({ callbackUrl: `/${locale}/login` });
    }
  }, [session?.error, locale]);

  useEffect(() => {
    const accessToken = session?.accessToken;
    if (!accessToken || status !== "authenticated") {
      return;
    }

    if (isJwtExpired(accessToken)) {
      void update();
    }
  }, [session?.accessToken, status, update]);

  return session?.accessToken;
};
