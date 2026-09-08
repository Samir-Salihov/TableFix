"use client";

import { useTranslations } from "next-intl";

import { ThemeToggle } from "@/components/layout/theme-toggle";

export const ThemeSection = () => {
  const t = useTranslations("settings.theme");

  return (
    <div className="space-y-3">
      <p className="text-sm text-muted-foreground">{t("description")}</p>
      <ThemeToggle showLabel />
    </div>
  );
};
