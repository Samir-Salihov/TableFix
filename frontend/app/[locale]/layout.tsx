import { Inter, JetBrains_Mono } from "next/font/google";
import { notFound } from "next/navigation";
import { getMessages, setRequestLocale } from "next-intl/server";

import { AppProviders } from "@/components/providers/app-providers";
import { LocaleHtmlLang } from "@/components/providers/locale-html-lang";
import { routing } from "@/i18n/routing";

const inter = Inter({
  subsets: ["latin", "cyrillic"],
  variable: "--font-sans",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin", "cyrillic"],
  variable: "--font-mono",
});

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

interface LocaleLayoutProps {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}

export default async function LocaleLayout({
  children,
  params,
}: LocaleLayoutProps) {
  const { locale } = await params;

  if (!routing.locales.includes(locale as "ru" | "en")) {
    notFound();
  }

  setRequestLocale(locale);
  const messages = await getMessages();

  return (
    <div className={`${inter.variable} ${jetbrainsMono.variable} min-h-screen`}>
      <LocaleHtmlLang locale={locale} />
      <AppProviders locale={locale} messages={messages}>
        {children}
      </AppProviders>
    </div>
  );
}
