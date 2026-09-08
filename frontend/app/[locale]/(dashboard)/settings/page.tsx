"use client";

import { useTranslations } from "next-intl";
import { useParams } from "next/navigation";

import { AccentSection } from "@/components/features/settings/accent-section";
import { AssigneesSection } from "@/components/features/settings/assignees-section";
import { LocaleSection } from "@/components/features/settings/locale-section";
import { ProfileSection } from "@/components/features/settings/profile-section";
import { ThemeSection } from "@/components/features/settings/theme-section";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function SettingsPage() {
  const t = useTranslations("settings");
  const params = useParams<{ locale: string }>();
  const locale = params.locale;

  return (
    <div className="space-y-8">
      <div className="space-y-2">
        <h1 className="text-3xl font-bold tracking-tight">{t("title")}</h1>
        <p className="text-muted-foreground">{t("subtitle")}</p>
      </div>

      <Card className="rounded-xl border bg-card shadow-sm">
        <CardHeader>
          <CardTitle className="text-xl font-semibold">{t("profile.title")}</CardTitle>
        </CardHeader>
        <CardContent>
          <ProfileSection />
        </CardContent>
      </Card>

      <Card className="rounded-xl border bg-card shadow-sm">
        <CardHeader>
          <CardTitle className="text-xl font-semibold">{t("assignees.title")}</CardTitle>
        </CardHeader>
        <CardContent>
          <AssigneesSection />
        </CardContent>
      </Card>

      <Card className="rounded-xl border bg-card shadow-sm">
        <CardHeader>
          <CardTitle className="text-xl font-semibold">{t("locale.title")}</CardTitle>
        </CardHeader>
        <CardContent>
          <LocaleSection locale={locale} />
        </CardContent>
      </Card>

      <Card className="rounded-xl border bg-card shadow-sm">
        <CardHeader>
          <CardTitle className="text-xl font-semibold">{t("theme.title")}</CardTitle>
        </CardHeader>
        <CardContent>
          <ThemeSection />
        </CardContent>
      </Card>

      <Card className="rounded-xl border bg-card shadow-sm">
        <CardHeader>
          <CardTitle className="text-xl font-semibold">{t("accent.title")}</CardTitle>
        </CardHeader>
        <CardContent>
          <AccentSection />
        </CardContent>
      </Card>
    </div>
  );
}
