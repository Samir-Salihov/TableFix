"use client";

import { useParams } from "next/navigation";

import { GuestLocaleToggle } from "@/components/layout/guest-locale-toggle";
import { ThemeToggle } from "@/components/layout/theme-toggle";

export const AuthToolbar = () => {
  const params = useParams<{ locale: string }>();
  const locale = params.locale ?? "ru";

  return (
    <div className="fixed top-4 right-4 z-50 flex items-center gap-3 rounded-xl border border-border bg-card/90 px-3 py-2 shadow-sm backdrop-blur-sm sm:top-6 sm:right-6">
      <GuestLocaleToggle locale={locale} />
      <div className="h-5 w-px bg-border" />
      <ThemeToggle showLabel />
    </div>
  );
};
