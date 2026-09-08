"use client";

import { useTranslations } from "next-intl";

import { LocaleToggle } from "@/components/layout/locale-toggle";

interface LocaleSectionProps {
  locale: string;
}

export const LocaleSection = ({ locale }: LocaleSectionProps) => {
  const t = useTranslations("settings.locale");

  return (
    <div className="space-y-3">
      <p className="text-sm text-muted-foreground">{t("description")}</p>
      <LocaleToggle locale={locale} />
    </div>
  );
};
