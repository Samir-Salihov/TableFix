"use client";

import { useAccentColor } from "@/hooks/use-accent-color";

interface AccentApplierProps {
  children: React.ReactNode;
}

export const AccentApplier = ({ children }: AccentApplierProps) => {
  useAccentColor();
  return children;
};
