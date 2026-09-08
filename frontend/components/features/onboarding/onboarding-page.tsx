"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { useState } from "react";

import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useProfile, useUpdateProfile } from "@/hooks/use-profile";
import { cn } from "@/lib/utils";

const SECTION_IDS = [
  "welcome",
  "upload",
  "history",
  "analytics",
  "templates",
  "webhooks",
  "settings",
  "admin",
] as const;

export const OnboardingPage = () => {
  const t = useTranslations("onboarding");
  const params = useParams<{ locale: string }>();
  const locale = params.locale ?? "ru";
  const [active, setActive] = useState<(typeof SECTION_IDS)[number]>("welcome");
  const [completed, setCompleted] = useState<Set<string>>(new Set());
  const { data: profile } = useProfile();
  const updateProfile = useUpdateProfile();

  const markComplete = (id: string) => {
    setCompleted((prev) => new Set(prev).add(id));
  };

  const finishOnboarding = () => {
    updateProfile.mutate({ onboarding_completed: true });
  };

  const sectionLinks: Record<string, string> = {
    upload: `/${locale}/upload`,
    history: `/${locale}/history`,
    analytics: `/${locale}/history`,
    templates: `/${locale}/templates`,
    webhooks: `/${locale}/webhooks`,
    settings: `/${locale}/settings`,
    admin: `/${locale}/admin`,
  };

  return (
    <div className="space-y-8">
      <div className="space-y-2">
        <h1 className="text-3xl font-bold tracking-tight">{t("title")}</h1>
        <p className="text-muted-foreground">{t("subtitle")}</p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[240px_1fr]">
        <nav className="space-y-1">
          {SECTION_IDS.map((id) => {
            if (id === "admin" && profile?.role !== "admin") {
              return null;
            }
            return (
              <button
                key={id}
                type="button"
                onClick={() => setActive(id)}
                className={cn(
                  "flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm transition-colors",
                  active === id
                    ? "bg-primary/10 text-foreground"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground",
                )}
              >
                <span>{t(`sections.${id}.title`)}</span>
                {completed.has(id) ? (
                  <span className="text-xs text-emerald-500">✓</span>
                ) : null}
              </button>
            );
          })}
        </nav>

        <Card className="rounded-xl border bg-card shadow-sm">
          <CardHeader>
            <CardTitle>{t(`sections.${active}.title`)}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-sm leading-relaxed text-muted-foreground">
              {t(`sections.${active}.body`)}
            </p>
            <ul className="list-disc space-y-2 pl-5 text-sm text-muted-foreground">
              {(t.raw(`sections.${active}.steps`) as string[]).map((step) => (
                <li key={step}>{step}</li>
              ))}
            </ul>
            <div className="flex flex-wrap gap-2 pt-2">
              {sectionLinks[active] ? (
                <Link
                  href={sectionLinks[active]}
                  className={buttonVariants({ variant: "outline", size: "sm" })}
                >
                  {t("openPage")}
                </Link>
              ) : null}
              <Button size="sm" onClick={() => markComplete(active)}>
                {t("markComplete")}
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="flex justify-end">
        <Button onClick={finishOnboarding} disabled={updateProfile.isPending}>
          {t("finish")}
        </Button>
      </div>
    </div>
  );
};
