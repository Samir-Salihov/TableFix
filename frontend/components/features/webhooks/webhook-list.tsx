"use client";

import { Send, Trash2 } from "lucide-react";
import { useTranslations } from "next-intl";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { WebhookConfig } from "@/types/webhook";

interface WebhookListProps {
  webhooks: WebhookConfig[];
  onDelete: (id: string) => void;
  onTest: (id: string) => void;
  isDeleting?: boolean;
  isTesting?: boolean;
}

export const WebhookList = ({
  webhooks,
  onDelete,
  onTest,
  isDeleting = false,
  isTesting = false,
}: WebhookListProps) => {
  const t = useTranslations("webhooks");

  if (webhooks.length === 0) {
    return <p className="text-sm text-muted-foreground">{t("empty")}</p>;
  }

  return (
    <div className="space-y-3">
      {webhooks.map((webhook) => (
        <div
          key={webhook.id}
          className="flex flex-col gap-3 rounded-lg border border-border p-4 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="space-y-1">
            <p className="font-mono text-sm break-all">{webhook.url}</p>
            <div className="flex flex-wrap gap-1">
              {webhook.events.map((event) => (
                <Badge key={event} variant="secondary">
                  {t(`events.${event.replace(".", "_")}`)}
                </Badge>
              ))}
              {!webhook.is_active ? (
                <Badge variant="outline">{t("inactive")}</Badge>
              ) : null}
            </div>
          </div>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => onTest(webhook.id)}
              disabled={isTesting}
            >
              <Send className="size-4" />
              {t("test")}
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => onDelete(webhook.id)}
              disabled={isDeleting}
            >
              <Trash2 className="size-4" />
              {t("delete")}
            </Button>
          </div>
        </div>
      ))}
    </div>
  );
};
