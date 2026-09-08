"use client";

import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import type { ValidationSettings } from "@/types/admin";

interface ValidationSettingsFormProps {
  settings: ValidationSettings;
  onSubmit: (data: { smtp_enabled: boolean; junk_words: string[] }) => void;
  isSubmitting?: boolean;
}

const linesFromList = (items: string[]): string => items.join("\n");

const parseLines = (value: string): string[] =>
  value
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);

export const ValidationSettingsForm = ({
  settings,
  onSubmit,
  isSubmitting = false,
}: ValidationSettingsFormProps) => {
  const t = useTranslations("admin.settings");
  const [smtpEnabled, setSmtpEnabled] = useState(settings.smtp_enabled);
  const [junkWords, setJunkWords] = useState(linesFromList(settings.junk_words));

  useEffect(() => {
    setSmtpEnabled(settings.smtp_enabled);
    setJunkWords(linesFromList(settings.junk_words));
  }, [settings]);

  return (
    <form
      className="space-y-4"
      onSubmit={(event) => {
        event.preventDefault();
        const words = parseLines(junkWords);
        if (words.length === 0) {
          return;
        }
        onSubmit({ smtp_enabled: smtpEnabled, junk_words: words });
      }}
    >
      <label className="flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          checked={smtpEnabled}
          onChange={(event) => setSmtpEnabled(event.target.checked)}
          disabled={isSubmitting}
          className="size-4 rounded border border-input"
        />
        {t("smtpEnabled")}
      </label>

      <div className="space-y-2">
        <Label htmlFor="junk-words">{t("junkWords")}</Label>
        <textarea
          id="junk-words"
          value={junkWords}
          onChange={(event) => setJunkWords(event.target.value)}
          disabled={isSubmitting}
          rows={8}
          className="w-full rounded-lg border border-input bg-transparent px-2.5 py-2 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30"
        />
      </div>

      <Button type="submit" disabled={isSubmitting}>
        {t("save")}
      </Button>
    </form>
  );
};
