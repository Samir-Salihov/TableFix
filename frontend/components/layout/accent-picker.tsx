"use client";

import { useTranslations } from "next-intl";

import { useProfile, useUpdateProfile } from "@/hooks/use-profile";
import { applyAccentColor } from "@/hooks/use-accent-color";
import {
  ACCENT_COLORS,
  type AccentColor,
  isAccentColor,
} from "@/lib/accent-colors";
import { cn } from "@/lib/utils";

const accentSwatchClass: Record<AccentColor, string> = {
  stone: "bg-stone-800",
  amber: "bg-amber-900",
  orange: "bg-orange-900",
  rose: "bg-rose-900",
};

interface AccentPickerProps {
  compact?: boolean;
}

export const AccentPicker = ({ compact = false }: AccentPickerProps) => {
  const t = useTranslations("settings.accent");
  const { data: profile } = useProfile();
  const updateProfile = useUpdateProfile();

  const value: AccentColor = isAccentColor(profile?.accent_color)
    ? profile.accent_color
    : "stone";

  const handleChange = (accent: AccentColor) => {
    if (accent === value) {
      return;
    }

    applyAccentColor(accent, "dark");
    updateProfile.mutate({ accent_color: accent });
  };

  if (compact) {
    return (
      <div className="hidden sm:flex items-center gap-2">
        <div className="flex items-center gap-2">
          {ACCENT_COLORS.map((accent) => (
            <button
              key={accent}
              type="button"
              title={t(accent)}
              aria-label={t(accent)}
              disabled={updateProfile.isPending}
              onClick={() => handleChange(accent)}
              className={cn(
                "size-6 rounded-full border-2 transition-all duration-150",
                accentSwatchClass[accent],
                value === accent
                  ? "border-foreground ring-2 ring-ring ring-offset-2 ring-offset-background"
                  : "border-transparent opacity-80 hover:opacity-100",
              )}
            />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className={cn("flex items-center gap-2", "flex-col items-start")}>
      {!compact ? (
        <p className="text-sm font-medium">{t("title")}</p>
      ) : null}
      <div className="flex items-center gap-2">
        {ACCENT_COLORS.map((accent) => (
          <button
            key={accent}
            type="button"
            title={t(accent)}
            aria-label={t(accent)}
            disabled={updateProfile.isPending}
            onClick={() => handleChange(accent)}
            className={cn(
              "size-6 rounded-full border-2 transition-all duration-150",
              accentSwatchClass[accent],
              value === accent
                ? "border-foreground ring-2 ring-ring ring-offset-2 ring-offset-background"
                : "border-transparent opacity-80 hover:opacity-100",
            )}
          />
        ))}
      </div>
    </div>
  );
};
