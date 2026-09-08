import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/** Cleaned output is always .xlsx regardless of upload format (.xls HTML, .html, etc.). */
export function getCleanedDownloadFilename(originalFilename: string): string {
  const base = originalFilename.replace(/\.[^.]+$/, "") || "table";
  return `cleaned_${base}.xlsx`;
}
