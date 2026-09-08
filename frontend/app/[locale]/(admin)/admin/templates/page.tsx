"use client";

import { useTranslations } from "next-intl";
import { useMemo, useState } from "react";

import { TemplateForm } from "@/components/features/templates/template-form";
import { TemplateList } from "@/components/features/templates/template-list";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useTemplateMutations, useTemplates } from "@/hooks/use-templates";
import type { FilterTemplate } from "@/types/template";

export default function AdminTemplatesPage() {
  const t = useTranslations("admin.templates");
  const { data: templates, isLoading, isError, refetch } = useTemplates();
  const { createMutation, updateMutation, deleteMutation } = useTemplateMutations();
  const [editing, setEditing] = useState<FilterTemplate | null>(null);
  const [showCreate, setShowCreate] = useState(false);

  const globalTemplates = useMemo(
    () => (templates ?? []).filter((template) => template.is_global),
    [templates],
  );

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-2">
          <h1 className="text-3xl font-bold tracking-tight">{t("title")}</h1>
          <p className="text-muted-foreground">{t("subtitle")}</p>
        </div>
        <Button
          onClick={() => {
            setShowCreate(true);
            setEditing(null);
          }}
        >
          {t("create")}
        </Button>
      </div>

      {showCreate || editing ? (
        <Card className="rounded-xl border bg-card shadow-sm">
          <CardHeader>
            <CardTitle className="text-xl font-semibold">
              {editing ? t("editTitle") : t("createTitle")}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <TemplateForm
              initial={editing ?? undefined}
              isSubmitting={createMutation.isPending || updateMutation.isPending}
              onCancel={() => {
                setShowCreate(false);
                setEditing(null);
              }}
              onSubmit={(data) => {
                const payload = { ...data, is_global: true };
                if (editing) {
                  updateMutation.mutate(
                    { id: editing.id, ...payload },
                    { onSuccess: () => setEditing(null) },
                  );
                  return;
                }
                createMutation.mutate(payload, {
                  onSuccess: () => setShowCreate(false),
                });
              }}
            />
          </CardContent>
        </Card>
      ) : null}

      <Card className="rounded-xl border bg-card shadow-sm">
        <CardHeader>
          <CardTitle className="text-xl font-semibold">{t("listTitle")}</CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? <Skeleton className="h-32 w-full" /> : null}
          {isError ? (
            <div className="flex items-center justify-between rounded-lg border border-border p-4">
              <p className="text-sm text-muted-foreground">{t("loadError")}</p>
              <Button variant="outline" size="sm" onClick={() => void refetch()}>
                {t("retry")}
              </Button>
            </div>
          ) : null}
          {!isLoading && !isError ? (
            <TemplateList
              templates={globalTemplates}
              allowGlobalDelete
              onEdit={(template) => {
                setEditing(template);
                setShowCreate(false);
              }}
              onDelete={(id) => deleteMutation.mutate(id)}
              isDeleting={deleteMutation.isPending}
            />
          ) : null}
        </CardContent>
      </Card>
    </div>
  );
}
