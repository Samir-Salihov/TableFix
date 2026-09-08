"use client";

import { useTranslations } from "next-intl";

import { AccentPicker } from "@/components/layout/accent-picker";

export const AccentSection = () => {
  const t = useTranslations("settings.accent");

  return (
    <div className="space-y-3">
      <p className="text-sm text-muted-foreground">{t("description")}</p>
      <AccentPicker />
    </div>
  );
};
