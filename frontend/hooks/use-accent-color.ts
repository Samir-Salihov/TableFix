"use client";

import { useTheme } from "next-themes";
import { useEffect } from "react";

import { useProfile } from "@/hooks/use-profile";
import {
  type AccentColor,
  getAccentCssVars,
  isAccentColor,
} from "@/lib/accent-colors";

export const applyAccentColor = (accent: AccentColor, theme: "light" | "dark") => {
  const vars = getAccentCssVars(accent, theme);
  const root = document.documentElement;
  Object.entries(vars).forEach(([key, value]) => {
    root.style.setProperty(key, value);
  });
};

export const useAccentColor = () => {
  const { resolvedTheme } = useTheme();
  const { data: profile } = useProfile();

  const accent: AccentColor = isAccentColor(profile?.accent_color)
    ? profile.accent_color
    : "stone";

  useEffect(() => {
    applyAccentColor(accent, "dark");
  }, [accent, resolvedTheme]);

  return accent;
};
