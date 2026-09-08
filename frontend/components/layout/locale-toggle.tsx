"use client";

import { useUpdateProfile } from "@/hooks/use-profile";
import { usePathname, useRouter } from "@/i18n/routing";

import {
  LocaleSwitcher,
  type AppLocale,
} from "@/components/layout/locale-switcher";

interface LocaleToggleProps {
  locale: string;
}

export const LocaleToggle = ({ locale }: LocaleToggleProps) => {
  const router = useRouter();
  const pathname = usePathname();
  const updateProfile = useUpdateProfile();

  const handleSwitch = (newLocale: AppLocale) => {
    if (newLocale === locale) {
      return;
    }

    router.replace(pathname, { locale: newLocale });
    updateProfile.mutate({ locale: newLocale });
  };

  return (
    <LocaleSwitcher
      locale={locale}
      disabled={updateProfile.isPending}
      onSwitch={handleSwitch}
    />
  );
};
