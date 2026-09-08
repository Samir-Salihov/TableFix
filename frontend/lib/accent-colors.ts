export const ACCENT_COLORS = ["stone", "amber", "orange", "rose"] as const;

export type AccentColor = (typeof ACCENT_COLORS)[number];

type ThemeMode = "light" | "dark";

interface AccentPalette {
  primary: string;
  primaryForeground: string;
  ring: string;
  sidebarPrimary: string;
  sidebarRing: string;
}

const darkAccentPalettes: Record<AccentColor, AccentPalette> = {
  stone: {
    primary: "hsl(25 8% 28%)",
    primaryForeground: "hsl(30 5% 95%)",
    ring: "hsl(25 8% 28%)",
    sidebarPrimary: "hsl(25 8% 28%)",
    sidebarRing: "hsl(25 8% 28%)",
  },
  amber: {
    primary: "hsl(38 55% 32%)",
    primaryForeground: "hsl(30 5% 95%)",
    ring: "hsl(38 55% 32%)",
    sidebarPrimary: "hsl(38 55% 32%)",
    sidebarRing: "hsl(38 55% 32%)",
  },
  orange: {
    primary: "hsl(25 65% 30%)",
    primaryForeground: "hsl(30 5% 95%)",
    ring: "hsl(25 65% 30%)",
    sidebarPrimary: "hsl(25 65% 30%)",
    sidebarRing: "hsl(25 65% 30%)",
  },
  rose: {
    primary: "hsl(350 45% 32%)",
    primaryForeground: "hsl(30 5% 95%)",
    ring: "hsl(350 45% 32%)",
    sidebarPrimary: "hsl(350 45% 32%)",
    sidebarRing: "hsl(350 45% 32%)",
  },
};

export const getAccentCssVars = (
  accent: AccentColor,
  _theme: ThemeMode,
): Record<string, string> => {
  const palette = darkAccentPalettes[accent];
  return {
    "--primary": palette.primary,
    "--primary-foreground": palette.primaryForeground,
    "--ring": palette.ring,
    "--sidebar-primary": palette.sidebarPrimary,
    "--sidebar-ring": palette.sidebarRing,
  };
};

export const isAccentColor = (value: string | null | undefined): value is AccentColor =>
  ACCENT_COLORS.includes(value as AccentColor);
