"use client";

import { Loader2 } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { useState } from "react";

import { PipelineTimeline } from "@/components/features/upload/pipeline-timeline";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { useAssigneeProfiles, useCampaignByTask, useMessageTemplates } from "@/hooks/use-campaigns";
import { useApiToken } from "@/hooks/use-api-token";
import { useTaskStatus } from "@/hooks/use-task-status";
import { apiDownload, apiPost } from "@/lib/api";
import { getCleanedDownloadFilename } from "@/lib/utils";
import { notify } from "@/lib/toast";
import { cn } from "@/lib/utils";
import type { AssigneeProfile, Campaign, CampaignMode, MessageTemplate } from "@/types/campaign";

interface CampaignPageProps {
  params: { locale: string; taskId: string };
}

export default function CampaignPage(_props: CampaignPageProps) {
  const resolvedParams = useParams<{ locale: string; taskId: string }>();
  const locale = resolvedParams.locale;
  const taskId = resolvedParams.taskId;
  const t = useTranslations("campaign");
  const token = useApiToken();

  const { data: task, refetch: refetchTask } = useTaskStatus(taskId);
  const { data: campaign, refetch: refetchCampaign } = useCampaignByTask(taskId);
  const { data: assignees = [] } = useAssigneeProfiles();
  const { data: templates = [] } = useMessageTemplates();

  const [mode, setMode] = useState<CampaignMode>("per_assignee");
  const [senderId, setSenderId] = useState("");
  const [templateId, setTemplateId] = useState("");
  const [subject, setSubject] = useState("");
  const [bodyText, setBodyText] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const notifyCampaignResult = (result: Campaign) => {
    if (result.status === "sent") {
      notify.success(
        t("sendStats", {
          sent: result.stats?.sent ?? 0,
          failed: result.stats?.failed ?? 0,
        }),
        "campaign",
      );
      return;
    }

    if (result.status === "partial_failure") {
      notify.error(
        t("sendStats", {
          sent: result.stats?.sent ?? 0,
          failed: result.stats?.failed ?? 0,
        }),
        "campaign",
      );
      return;
    }

    if (result.status === "failed") {
      notify.error(t("sendFailed"), "campaign");
    }
  };

  const handleCreateCampaign = async () => {
    if (!token || !subject.trim() || !bodyText.trim()) {
      return;
    }

    if (mode === "single_sender" && !senderId) {
      notify.error(t("selectSender"), "campaign");
      return;
    }

    setIsSubmitting(true);
    try {
      const selectedTemplate = templates.find((item) => item.id === templateId);
      const created = await apiPost<Campaign>(
        "/api/v1/campaigns",
        {
          task_id: taskId,
          mode,
          sender_assignee_id: mode === "single_sender" ? senderId : null,
          template_id: templateId || null,
          subject: selectedTemplate?.subject ?? subject,
          body_html: `<p>${(selectedTemplate?.body_text ?? bodyText).replace(/\n/g, "<br/>")}</p>`,
          body_text: selectedTemplate?.body_text ?? bodyText,
        },
        token,
      );
      const result = await apiPost<Campaign>(`/api/v1/campaigns/${created.id}/send`, {}, token);
      await refetchCampaign();
      await refetchTask();
      notifyCampaignResult(result);
    } catch (error) {
      notify.error(error instanceof Error ? error.message : t("sendFailed"), "campaign");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDraft = async () => {
    if (!token || !campaign) {
      return;
    }
    setIsSubmitting(true);
    try {
      await apiPost(`/api/v1/campaigns/${campaign.id}/draft`, {}, token);
      await refetchCampaign();
      await refetchTask();
      notify.success(t("draftCreated"), "campaign");
    } catch (error) {
      notify.error(error instanceof Error ? error.message : t("draftFailed"), "campaign");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSend = async () => {
    if (!token || !campaign) {
      return;
    }
    setIsSubmitting(true);
    try {
      const result = await apiPost<Campaign>(`/api/v1/campaigns/${campaign.id}/send`, {}, token);
      await refetchCampaign();
      await refetchTask();
      notifyCampaignResult(result);
    } catch (error) {
      notify.error(error instanceof Error ? error.message : t("sendFailed"), "campaign");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDownload = async () => {
    if (!token || !task) {
      return;
    }
    await apiDownload(
      `/api/v1/tasks/${task.id}/download`,
      token,
      getCleanedDownloadFilename(task.original_filename),
    );
  };

  if (!task) {
    return (
      <div className="flex items-center gap-2 text-muted-foreground">
        <Loader2 className="size-4 animate-spin" />
        {t("loading")}
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="space-y-2">
        <h1 className="text-3xl font-bold tracking-tight">{t("title")}</h1>
        <p className="text-muted-foreground">{task.original_filename}</p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>{t("pipelineTitle")}</CardTitle>
          </CardHeader>
          <CardContent>
            <PipelineTimeline
              currentStage={task.pipeline_stage}
              isFailed={task.status === "failed"}
            />
            <div className="mt-4 space-y-1 text-sm text-muted-foreground">
              <p>
                {t("stats", {
                  valid: task.valid_count,
                  removed: task.removed_count,
                })}
              </p>
            </div>
            <Button variant="outline" className="mt-4" onClick={handleDownload}>
              {t("download")}
            </Button>
            <Link
              href={`/${locale}/analytics/${task.id}`}
              className={cn(buttonVariants({ variant: "ghost" }), "mt-4 ml-2 inline-flex")}
            >
              {t("analytics")}
            </Link>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>{t("mailingTitle")}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {!campaign ? (
              <>
                <div className="space-y-2">
                  <Label>{t("mode")}</Label>
                  <Select
                    value={mode}
                    onChange={(event) => setMode(event.target.value as CampaignMode)}
                  >
                    <option value="per_assignee">{t("modePerAssignee")}</option>
                    <option value="single_sender">{t("modeSingleSender")}</option>
                  </Select>
                </div>

                {mode === "single_sender" ? (
                  <div className="space-y-2">
                    <Label>{t("sender")}</Label>
                    <Select value={senderId} onChange={(event) => setSenderId(event.target.value)}>
                      <option value="">{t("selectSender")}</option>
                      {assignees.map((assignee) => (
                        <option key={assignee.id} value={assignee.id}>
                          {assignee.name} ({assignee.email})
                        </option>
                      ))}
                    </Select>
                  </div>
                ) : null}

                <div className="space-y-2">
                  <Label>{t("template")}</Label>
                  <Select value={templateId} onChange={(event) => setTemplateId(event.target.value)}>
                    <option value="">{t("noTemplate")}</option>
                    {templates.map((template) => (
                      <option key={template.id} value={template.id}>
                        {template.name}
                      </option>
                    ))}
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label>{t("subject")}</Label>
                  <Input value={subject} onChange={(event) => setSubject(event.target.value)} />
                </div>

                <div className="space-y-2">
                  <Label>{t("body")}</Label>
                  <textarea
                    className="min-h-32 w-full rounded-lg border bg-background px-3 py-2 text-sm"
                    value={bodyText}
                    onChange={(event) => setBodyText(event.target.value)}
                  />
                </div>

                <Button disabled={isSubmitting} onClick={handleCreateCampaign}>
                  {isSubmitting ? t("sending") : t("send")}
                </Button>
              </>
            ) : (
              <div className="space-y-3">
                <p className="text-sm">
                  {t("campaignStatus", { status: campaign.status })}
                </p>
                {campaign.stats ? (
                  <p className="text-sm text-muted-foreground">
                    {t("sendStats", {
                      sent: campaign.stats.sent ?? 0,
                      failed: campaign.stats.failed ?? 0,
                    })}
                  </p>
                ) : null}
                <div className="flex flex-wrap gap-2">
                  <Button disabled={isSubmitting} onClick={handleSend}>
                    {isSubmitting ? t("sending") : t("send")}
                  </Button>
                  <Button variant="outline" disabled={isSubmitting} onClick={handleDraft}>
                    {t("saveDraft")}
                  </Button>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
