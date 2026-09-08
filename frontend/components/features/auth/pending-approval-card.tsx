"use client";

import { Clock, MessageCircle } from "lucide-react";
import { useTranslations } from "next-intl";
import Link from "next/link";

interface PendingApprovalCardProps {
  locale: string;
  email?: string;
}

export const PendingApprovalCard = ({ locale, email }: PendingApprovalCardProps) => {
  const t = useTranslations("auth.pending");

  return (
    <div className="diprella w-full max-w-lg">
      <div className="diprella__main diprella__main--pending relative mx-auto min-h-[420px] w-full max-w-lg px-8 py-10">
        <div className="flex flex-col items-center text-center">
          <div className="mb-6 flex size-16 items-center justify-center rounded-full border border-border bg-card shadow-sm">
            <Clock className="size-8 text-primary animate-pulse" />
          </div>
          <h1 className="diprella__title !leading-tight">{t("title")}</h1>
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-muted-foreground">
            {t("description")}
          </p>
          {email ? (
            <p className="mt-2 font-mono text-xs text-muted-foreground">{email}</p>
          ) : null}
          <p className="mt-6 text-sm text-muted-foreground">{t("wait")}</p>
          <a
            href="https://t.me/samik_qwer"
            target="_blank"
            rel="noopener noreferrer"
            className="diprella__button mt-6 inline-flex items-center gap-2 !mt-8"
          >
            <MessageCircle className="size-4" />
            {t("contactAdmin")}
          </a>
          <Link
            href={`/${locale}/login`}
            className="mt-4 text-sm text-muted-foreground underline-offset-4 hover:underline"
          >
            {t("backToLogin")}
          </Link>
        </div>
      </div>
    </div>
  );
};
