"use client";

import { Loader2, Mail } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAssigneeProfiles } from "@/hooks/use-campaigns";
import { useApiToken } from "@/hooks/use-api-token";
import { apiDelete, apiGet, apiPost } from "@/lib/api";
import { notify } from "@/lib/toast";

export const AssigneesSection = () => {
  const t = useTranslations("settings.assignees");
  const token = useApiToken();
  const { data: profiles = [], refetch, isLoading } = useAssigneeProfiles();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");

  const handleCreate = async () => {
    if (!token || !name.trim() || !email.trim()) {
      return;
    }
    try {
      await apiPost("/api/v1/assignees", { name: name.trim(), email: email.trim() }, token);
      setName("");
      setEmail("");
      await refetch();
      notify.success(t("created"), "settings");
    } catch (error) {
      notify.error(error instanceof Error ? error.message : t("createFailed"), "settings");
    }
  };

  const handleConnectGmail = async (profileId: string) => {
    if (!token) {
      return;
    }
    try {
      const data = await apiGet<{ authorization_url: string }>(
        `/api/v1/assignees/${profileId}/gmail/connect`,
        token,
      );
      window.location.href = data.authorization_url;
    } catch (error) {
      notify.error(error instanceof Error ? error.message : t("connectFailed"), "settings");
    }
  };

  const handleDelete = async (profileId: string) => {
    if (!token) {
      return;
    }
    try {
      await apiDelete(`/api/v1/assignees/${profileId}`, token);
      await refetch();
    } catch (error) {
      notify.error(error instanceof Error ? error.message : t("deleteFailed"), "settings");
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center gap-2 text-muted-foreground">
        <Loader2 className="size-4 animate-spin" />
        {t("loading")}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-2">
          <Label>{t("name")}</Label>
          <Input value={name} onChange={(event) => setName(event.target.value)} />
        </div>
        <div className="space-y-2">
          <Label>{t("email")}</Label>
          <Input
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />
        </div>
      </div>
      <Button onClick={handleCreate}>{t("add")}</Button>

      <div className="space-y-2">
        {profiles.length === 0 ? (
          <p className="text-sm text-muted-foreground">{t("empty")}</p>
        ) : (
          profiles.map((profile) => (
            <div
              key={profile.id}
              className="flex flex-col gap-2 rounded-lg border p-3 sm:flex-row sm:items-center sm:justify-between"
            >
              <div>
                <p className="font-medium">{profile.name}</p>
                <p className="text-sm text-muted-foreground">{profile.email}</p>
                <p className="text-xs text-muted-foreground">
                  {profile.gmail_connected ? t("gmailConnected") : t("gmailNotConnected")}
                </p>
              </div>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleConnectGmail(profile.id)}
                >
                  <Mail className="size-4" />
                  {t("connectGmail")}
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => handleDelete(profile.id)}
                >
                  {t("delete")}
                </Button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
