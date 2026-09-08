"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { FieldError } from "@/components/ui/field-error";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { validateUrl } from "@/lib/validators";
import { cn } from "@/lib/utils";
import type { WebhookEvent } from "@/types/webhook";

const EVENTS: WebhookEvent[] = ["task.completed", "task.failed"];

interface WebhookFormProps {
  onSubmit: (data: { url: string; events: WebhookEvent[]; is_active: boolean }) => void;
  isSubmitting?: boolean;
}

export const WebhookForm = ({ onSubmit, isSubmitting = false }: WebhookFormProps) => {
  const t = useTranslations("webhooks");
  const tValidation = useTranslations("validation");
  const [url, setUrl] = useState("");
  const [urlError, setUrlError] = useState<string | null>(null);
  const [eventsError, setEventsError] = useState<string | null>(null);
  const [events, setEvents] = useState<WebhookEvent[]>(["task.completed"]);
  const [isActive, setIsActive] = useState(true);

  const toggleEvent = (event: WebhookEvent) => {
    setEvents((prev) =>
      prev.includes(event) ? prev.filter((item) => item !== event) : [...prev, event],
    );
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const trimmedUrl = url.trim();
    let hasError = false;

    if (!trimmedUrl) {
      setUrlError(tValidation("required"));
      hasError = true;
    } else {
      const urlKey = validateUrl(trimmedUrl);
      if (urlKey) {
        setUrlError(tValidation(urlKey));
        hasError = true;
      } else {
        setUrlError(null);
      }
    }

    if (events.length === 0) {
      setEventsError(tValidation("required"));
      hasError = true;
    } else {
      setEventsError(null);
    }

    if (hasError) {
      return;
    }

    onSubmit({ url: trimmedUrl, events, is_active: isActive });
    setUrl("");
    setEvents(["task.completed"]);
    setIsActive(true);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="webhook-url">{t("form.url")}</Label>
        <Input
          id="webhook-url"
          type="url"
          value={url}
          onChange={(event) => {
            setUrl(event.target.value);
            if (urlError) {
              setUrlError(null);
            }
          }}
          placeholder="https://example.com/webhook"
          disabled={isSubmitting}
          aria-invalid={Boolean(urlError)}
          className={cn(urlError && "border-destructive focus-visible:ring-destructive/30")}
        />
        <FieldError message={urlError} />
      </div>

      <div className="space-y-2">
        <p className="text-sm font-medium">{t("form.events")}</p>
        <div className="flex flex-col gap-2">
          {EVENTS.map((event) => (
            <label key={event} className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={events.includes(event)}
                onChange={() => toggleEvent(event)}
                disabled={isSubmitting}
                className="size-4 rounded border border-input"
              />
              {t(`events.${event.replace(".", "_")}`)}
            </label>
          ))}
        </div>
        <FieldError message={eventsError} />
      </div>

      <label className="flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          checked={isActive}
          onChange={(event) => setIsActive(event.target.checked)}
          disabled={isSubmitting}
          className="size-4 rounded border border-input"
        />
        {t("form.active")}
      </label>

      <Button type="submit" disabled={isSubmitting}>
        {t("form.add")}
      </Button>
    </form>
  );
};
