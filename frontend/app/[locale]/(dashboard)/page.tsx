import Link from "next/link";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { OnboardingPrompt } from "@/components/features/onboarding/onboarding-prompt";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface DashboardPageProps {
  params: Promise<{ locale: string }>;
}

export default async function DashboardPage({ params }: DashboardPageProps) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("dashboard");

  return (
    <div className="space-y-6">
      <OnboardingPrompt />

      <div className="space-y-2">
        <h1 className="text-3xl font-bold tracking-tight">{t("welcome")}</h1>
        <p className="text-muted-foreground">{t("subtitle")}</p>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row">
        <Link
          href={`/${locale}/upload`}
          className={cn(buttonVariants({ size: "lg" }), "w-full sm:w-auto")}
        >
          {t("uploadAction")}
        </Link>
        <Link
          href={`/${locale}/history`}
          className={cn(
            buttonVariants({ variant: "outline", size: "lg" }),
            "w-full sm:w-auto",
          )}
        >
          {t("historyAction")}
        </Link>
      </div>
    </div>
  );
}
