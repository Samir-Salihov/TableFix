"use client";

import { Pencil, Trash2 } from "lucide-react";
import { useTranslations } from "next-intl";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { FilterTemplate } from "@/types/template";

interface TemplateListProps {
  templates: FilterTemplate[];
  onEdit: (template: FilterTemplate) => void;
  onDelete: (id: string) => void;
  isDeleting?: boolean;
  allowGlobalDelete?: boolean;
}

export const TemplateList = ({
  templates,
  onEdit,
  onDelete,
  isDeleting = false,
  allowGlobalDelete = false,
}: TemplateListProps) => {
  const t = useTranslations("templates");

  if (templates.length === 0) {
    return <p className="text-sm text-muted-foreground">{t("empty")}</p>;
  }

  return (
    <div className="space-y-3">
      {templates.map((template) => (
        <div
          key={template.id}
          className="flex flex-col gap-3 rounded-lg border border-border p-4 sm:flex-row sm:items-start sm:justify-between"
        >
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <p className="text-sm font-medium">{template.name}</p>
              {template.is_global ? (
                <Badge variant="secondary">{t("globalBadge")}</Badge>
              ) : null}
            </div>
            {template.description ? (
              <p className="text-xs text-muted-foreground">{template.description}</p>
            ) : null}
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => onEdit(template)}
              disabled={isDeleting}
            >
              <Pencil className="size-4" />
              {t("edit")}
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => onDelete(template.id)}
              disabled={isDeleting || (template.is_global && !allowGlobalDelete)}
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
