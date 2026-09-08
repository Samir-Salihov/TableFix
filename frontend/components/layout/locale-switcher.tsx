"use client";

import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const LOCALES = ["ru", "en"] as const;

export type AppLocale = (typeof LOCALES)[number];

interface LocaleSwitcherProps {
  locale: string;
  disabled?: boolean;
  onSwitch: (locale: AppLocale) => void;
}

export const LocaleSwitcher = ({
  locale,
  disabled = false,
  onSwitch,
}: LocaleSwitcherProps) => (
  <div className="flex items-center gap-1">
    {LOCALES.map((item) => (
      <button
        key={item}
        type="button"
        disabled={disabled}
        onClick={() => onSwitch(item)}
        className={cn(
          buttonVariants({
            variant: locale === item ? "secondary" : "ghost",
            size: "sm",
          }),
          "min-w-10 uppercase",
        )}
      >
        {item}
      </button>
    ))}
  </div>
);
