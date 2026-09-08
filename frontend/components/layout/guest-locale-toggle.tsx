"use client";

import { usePathname, useRouter } from "@/i18n/routing";

import {
  LocaleSwitcher,
  type AppLocale,
} from "@/components/layout/locale-switcher";

interface GuestLocaleToggleProps {
  locale: string;
}

export const GuestLocaleToggle = ({ locale }: GuestLocaleToggleProps) => {
  const router = useRouter();
  const pathname = usePathname();

  const handleSwitch = (newLocale: AppLocale) => {
    if (newLocale === locale) {
      return;
    }

    router.replace(pathname, { locale: newLocale });
  };

  return <LocaleSwitcher locale={locale} onSwitch={handleSwitch} />;
};
