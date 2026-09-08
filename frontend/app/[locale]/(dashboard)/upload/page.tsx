"use client";

import { Loader2 } from "lucide-react";
import { useParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { useState } from "react";

import {
  AssigneeForm,
} from "@/components/features/upload/assignee-form";
import {
  buildFormatConfig,
  FormatWizard,
} from "@/components/features/upload/format-wizard";
import { DropZone } from "@/components/features/upload/drop-zone";
import { FilePreview } from "@/components/features/upload/file-preview";
import { PipelineTimeline } from "@/components/features/upload/pipeline-timeline";
import { TemplateSelector } from "@/components/features/upload/template-selector";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useApiToken } from "@/hooks/use-api-token";
import { useTaskStatus } from "@/hooks/use-task-status";
import { useUploadMutation } from "@/hooks/use-upload";
import { apiGet, apiPreviewUpload } from "@/lib/api";
import { countTableRows } from "@/lib/xlsx-utils";
import type { FormatConfig, FormatDetectionResult } from "@/types/format";
import type { AssigneeInput } from "@/types/campaign";
import type { Task } from "@/types/task";

export default function UploadPage() {
  const t = useTranslations("upload");
  const params = useParams<{ locale: string }>();
  const locale = params.locale;
  const token = useApiToken();

  const [file, setFile] = useState<File | null>(null);
  const [rowCount, setRowCount] = useState<number | null>(null);
  const [assignees, setAssignees] = useState<AssigneeInput[]>([
    { name: "", email: "" },
  ]);
  const [templateId, setTemplateId] = useState("");
  const [activeTaskId, setActiveTaskId] = useState<string | null>(null);
  const [detection, setDetection] = useState<FormatDetectionResult | null>(null);
  const [formatConfig, setFormatConfig] = useState<FormatConfig | null>(null);
  const [isPreviewLoading, setIsPreviewLoading] = useState(false);

  const uploadMutation = useUploadMutation();
  const { data: activeTask } = useTaskStatus(activeTaskId);

  const handleFileSelect = async (selectedFile: File) => {
    setFile(selectedFile);
    setRowCount(null);
    setDetection(null);
    setFormatConfig(null);

    const count = await countTableRows(selectedFile);
    setRowCount(count);

    if (!token) {
      return;
    }

    setIsPreviewLoading(true);
    try {
      const result = await apiPreviewUpload<FormatDetectionResult>(
        selectedFile,
        token,
      );
      setDetection(result);
      setFormatConfig(buildFormatConfig(result));
    } finally {
      setIsPreviewLoading(false);
    }
  };

  const waitForCompletion = async (taskId: string): Promise<Task> => {
    if (!token) {
      throw new Error("Not authenticated");
    }

    while (true) {
      const task = await apiGet<Task>(`/api/v1/tasks/${taskId}`, token);
      if (task.status === "completed" || task.status === "failed") {
        return task;
      }
      await new Promise((resolve) => setTimeout(resolve, 2000));
    }
  };

  const handleProcess = () => {
    if (!file || !formatConfig) {
      return;
    }

    const cleanedAssignees = assignees
      .map((item) => ({
        name: item.name.trim(),
        email: item.email.trim(),
      }))
      .filter((item) => item.name && item.email);

    if (cleanedAssignees.length === 0) {
      return;
    }

    uploadMutation.mutate({
      file,
      assignees: cleanedAssignees,
      locale,
      templateId: templateId || undefined,
      formatConfig,
      onTaskCreated: setActiveTaskId,
      waitForCompletion,
    });
  };

  const isProcessing =
    uploadMutation.isPending ||
    activeTask?.status === "pending" ||
    activeTask?.status === "processing";

  const pipelineStage = activeTask?.pipeline_stage ?? "format_review";

  const statusMessage = (() => {
    if (!activeTask) {
      return null;
    }
    if (activeTask.status === "pending") {
      return t("status.pending");
    }
    if (activeTask.status === "processing") {
      return t("status.processing");
    }
    if (activeTask.status === "completed" && uploadMutation.isPending) {
      return t("status.distributing");
    }
    return null;
  })();

  const showFormatWizard =
    detection && formatConfig && !detection.is_standard_format;

  return (
    <div className="space-y-8">
      <div className="space-y-2">
        <h1 className="text-3xl font-bold tracking-tight">{t("title")}</h1>
        <p className="text-muted-foreground">{t("subtitle")}</p>
      </div>

      <Card className="rounded-xl border bg-card shadow-sm">
        <CardHeader>
          <CardTitle className="text-xl font-semibold">{t("fileSection")}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          {!file ? (
            <DropZone
              onFileSelect={handleFileSelect}
              disabled={isProcessing}
              label={t("dropLabel")}
              hint={t("dropHint")}
              invalidTypeMessage={t("invalidType")}
            />
          ) : (
            <FilePreview
              file={file}
              rowCount={rowCount}
              rowCountLabel={t("rows")}
            />
          )}

          {isPreviewLoading ? (
            <p className="text-sm text-muted-foreground">{t("analyzing")}</p>
          ) : null}

          {showFormatWizard && formatConfig ? (
            <FormatWizard
              detection={detection}
              formatConfig={formatConfig}
              onChange={setFormatConfig}
            />
          ) : null}

          <TemplateSelector
            value={templateId}
            onChange={setTemplateId}
            disabled={isProcessing}
          />

          <AssigneeForm
            assignees={assignees}
            onChange={setAssignees}
            label={t("assigneesLabel")}
            addLabel={t("addAssignee")}
            namePlaceholder={t("assigneePlaceholder")}
            emailPlaceholder={t("assigneeEmailPlaceholder")}
            disabled={isProcessing}
          />

          {activeTask ? (
            <div className="rounded-xl border p-4">
              <p className="mb-3 text-sm font-medium">{t("pipelineTitle")}</p>
              <PipelineTimeline
                currentStage={pipelineStage}
                isFailed={activeTask.status === "failed"}
              />
            </div>
          ) : null}

          {statusMessage ? (
            <p className="text-sm text-muted-foreground">{statusMessage}</p>
          ) : null}

          <Button
            className="w-full sm:w-auto"
            disabled={!file || !formatConfig || isProcessing || isPreviewLoading}
            onClick={handleProcess}
          >
            {isProcessing ? (
              <>
                <Loader2 className="size-4 animate-spin" />
                {t("processing")}
              </>
            ) : (
              t("process")
            )}
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
