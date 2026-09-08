"use client";

import { Montserrat } from "next/font/google";
import { useParams, usePathname } from "next/navigation";

import { AuthPanel } from "@/components/features/auth/auth-panel";

const montserrat = Montserrat({
  subsets: ["latin", "cyrillic"],
  weight: ["400", "700", "800"],
});

export const AuthShell = () => {
  const pathname = usePathname();
  const params = useParams<{ locale: string }>();
  const locale = params.locale ?? "ru";
  const mode = pathname.includes("/register") ? "register" : "login";

  return (
    <div className={montserrat.className}>
      <AuthPanel mode={mode} locale={locale} />
    </div>
  );
};
