"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useTranslations } from "next-intl";

import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useProfile } from "@/hooks/use-profile";

export const OnboardingPrompt = () => {
  const t = useTranslations("onboarding.prompt");
  const params = useParams<{ locale: string }>();
  const locale = params.locale ?? "ru";
  const { data: profile } = useProfile();

  if (!profile || profile.onboarding_completed || profile.approval_status !== "approved") {
    return null;
  }

  return (
    <Card className="border-primary/30 bg-primary/5">
      <CardContent className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <p className="font-medium">{t("title")}</p>
          <p className="text-sm text-muted-foreground">{t("description")}</p>
        </div>
        <Link href={`/${locale}/onboarding`} className={buttonVariants()}>
          {t("cta")}
        </Link>
      </CardContent>
    </Card>
  );
};
