"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { FieldError } from "@/components/ui/field-error";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { validateName } from "@/lib/validators";
import { cn } from "@/lib/utils";
import type { FilterConfig, FilterTemplate } from "@/types/template";
import { DEFAULT_FILTER_CONFIG } from "@/types/template";

const STEP_KEYS = [
  "syntax",
  "gmail_only",
  "junk_pattern",
  "duplicate",
  "smtp",
] as const;

interface TemplateFormProps {
  initial?: FilterTemplate;
  onSubmit: (data: {
    name: string;
    description: string | null;
    config: FilterConfig;
  }) => void;
  onCancel?: () => void;
  isSubmitting?: boolean;
}

const parseLines = (value: string): string[] =>
  value
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);

const linesFromList = (items: string[]): string => items.join("\n");

export const TemplateForm = ({
  initial,
  onSubmit,
  onCancel,
  isSubmitting = false,
}: TemplateFormProps) => {
  const t = useTranslations("templates");
  const tValidation = useTranslations("validation");
  const [name, setName] = useState(initial?.name ?? "");
  const [nameError, setNameError] = useState<string | null>(null);
  const [description, setDescription] = useState(initial?.description ?? "");
  const [steps, setSteps] = useState(
    initial?.config.steps ?? DEFAULT_FILTER_CONFIG.steps,
  );
  const [junkPatterns, setJunkPatterns] = useState(
    linesFromList(initial?.config.custom_junk_patterns ?? []),
  );
  const [whitelist, setWhitelist] = useState(
    linesFromList(initial?.config.domain_whitelist ?? []),
  );
  const [blacklist, setBlacklist] = useState(
    linesFromList(initial?.config.domain_blacklist ?? []),
  );

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const errorKey = validateName(name);
    if (errorKey) {
      setNameError(tValidation(errorKey));
      return;
    }
    setNameError(null);

    onSubmit({
      name: name.trim(),
      description: description.trim() || null,
      config: {
        steps,
        custom_junk_patterns: parseLines(junkPatterns),
        domain_whitelist: parseLines(whitelist),
        domain_blacklist: parseLines(blacklist),
      },
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="template-name">{t("form.name")}</Label>
        <Input
          id="template-name"
          value={name}
          onChange={(event) => {
            setName(event.target.value);
            if (nameError) {
              setNameError(null);
            }
          }}
          placeholder={t("form.namePlaceholder")}
          disabled={isSubmitting}
          aria-invalid={Boolean(nameError)}
          className={cn(nameError && "border-destructive focus-visible:ring-destructive/30")}
        />
        <FieldError message={nameError} />
      </div>

      <div className="space-y-2">
        <Label htmlFor="template-description">{t("form.description")}</Label>
        <Input
          id="template-description"
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          placeholder={t("form.descriptionPlaceholder")}
          disabled={isSubmitting}
        />
      </div>

      <div className="space-y-2">
        <p className="text-sm font-medium">{t("form.steps")}</p>
        <div className="grid gap-2 sm:grid-cols-2">
          {STEP_KEYS.map((key) => (
            <label key={key} className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={steps[key]}
                onChange={(event) =>
                  setSteps((prev) => ({ ...prev, [key]: event.target.checked }))
                }
                disabled={isSubmitting}
                className="size-4 rounded border border-input"
              />
              {t(`steps.${key}`)}
            </label>
          ))}
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="junk-patterns">{t("form.junkPatterns")}</Label>
        <textarea
          id="junk-patterns"
          value={junkPatterns}
          onChange={(event) => setJunkPatterns(event.target.value)}
          placeholder={t("form.junkPatternsPlaceholder")}
          disabled={isSubmitting}
          rows={4}
          className="w-full rounded-lg border border-input bg-transparent px-2.5 py-2 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30"
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="whitelist">{t("form.whitelist")}</Label>
          <textarea
            id="whitelist"
            value={whitelist}
            onChange={(event) => setWhitelist(event.target.value)}
            placeholder={t("form.domainPlaceholder")}
            disabled={isSubmitting}
            rows={3}
            className="w-full rounded-lg border border-input bg-transparent px-2.5 py-2 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="blacklist">{t("form.blacklist")}</Label>
          <textarea
            id="blacklist"
            value={blacklist}
            onChange={(event) => setBlacklist(event.target.value)}
            placeholder={t("form.domainPlaceholder")}
            disabled={isSubmitting}
            rows={3}
            className="w-full rounded-lg border border-input bg-transparent px-2.5 py-2 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30"
          />
        </div>
      </div>

      <div className="flex gap-2">
        <Button type="submit" disabled={isSubmitting}>
          {initial ? t("form.save") : t("form.create")}
        </Button>
        {onCancel ? (
          <Button type="button" variant="outline" onClick={onCancel} disabled={isSubmitting}>
            {t("form.cancel")}
          </Button>
        ) : null}
      </div>
    </form>
  );
};
