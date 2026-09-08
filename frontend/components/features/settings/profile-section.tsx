"use client";

import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { FieldError } from "@/components/ui/field-error";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useProfile, useUpdateProfile, useUploadAvatar } from "@/hooks/use-profile";
import { resolveAvatarUrl } from "@/lib/avatar";
import { notify } from "@/lib/toast";
import { validateName, validateUrl } from "@/lib/validators";
import { cn } from "@/lib/utils";

type AvatarMode = "upload" | "url";

export const ProfileSection = () => {
  const t = useTranslations("settings.profile");
  const tValidation = useTranslations("validation");
  const tToasts = useTranslations("toasts");
  const { data: profile, isLoading } = useProfile();
  const updateProfile = useUpdateProfile();
  const uploadAvatar = useUploadAvatar();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [name, setName] = useState("");
  const [avatarUrl, setAvatarUrl] = useState("");
  const [avatarMode, setAvatarMode] = useState<AvatarMode>("upload");
  const [previewBroken, setPreviewBroken] = useState(false);
  const [errors, setErrors] = useState<{ name?: string; avatarUrl?: string }>({});

  useEffect(() => {
    if (profile) {
      setName(profile.name);
      setAvatarUrl(profile.avatar_url ?? "");
      setPreviewBroken(false);
    }
  }, [profile]);

  const resolvedPreview = resolveAvatarUrl(avatarUrl);
  const showPreviewImage = Boolean(resolvedPreview) && !previewBroken;

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const nameError = validateName(name);
    const avatarError =
      avatarMode === "url" && avatarUrl.trim()
        ? validateUrl(avatarUrl)
        : null;

    const nextErrors = {
      name: nameError ? tValidation(nameError) : undefined,
      avatarUrl: avatarError ? tValidation(avatarError) : undefined,
    };
    setErrors(nextErrors);
    if (nextErrors.name || nextErrors.avatarUrl) {
      return;
    }

    updateProfile.mutate(
      {
        name: name.trim(),
        avatar_url: avatarMode === "url" ? avatarUrl.trim() || null : avatarUrl || null,
      },
      {
        onSuccess: () => {
          notify.success(tToasts("settingsSaved"), "profile");
        },
      },
    );
  };

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }

    uploadAvatar.mutate(file, {
      onSuccess: (user) => {
        setAvatarUrl(user.avatar_url ?? "");
        setAvatarMode("upload");
        setPreviewBroken(false);
        notify.success(tToasts("settingsSaved"), "profile");
      },
    });

    event.target.value = "";
  };

  if (isLoading) {
    return null;
  }

  const initials = profile?.email?.slice(0, 2).toUpperCase() ?? "TF";
  const isSaving = updateProfile.isPending || uploadAvatar.isPending;

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="flex items-center gap-4">
        <Avatar className="size-14">
          {showPreviewImage ? (
            <AvatarImage
              src={resolvedPreview ?? undefined}
              alt={name}
              onError={() => setPreviewBroken(true)}
            />
          ) : null}
          <AvatarFallback>{initials}</AvatarFallback>
        </Avatar>
        <div className="space-y-1">
          <p className="text-sm font-medium">{profile?.email}</p>
          <p className="text-xs text-muted-foreground">{t("avatarHint")}</p>
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="profile-name">{t("name")}</Label>
        <Input
          id="profile-name"
          value={name}
          onChange={(event) => {
            setName(event.target.value);
            if (errors.name) {
              setErrors((prev) => ({ ...prev, name: undefined }));
            }
          }}
          placeholder={t("namePlaceholder")}
          disabled={isSaving}
          aria-invalid={Boolean(errors.name)}
          className={cn(errors.name && "border-destructive focus-visible:ring-destructive/30")}
        />
        <FieldError message={errors.name} />
      </div>

      <div className="space-y-3">
        <Label>{t("avatar")}</Label>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setAvatarMode("upload")}
            className={cn(
              "rounded-lg border px-3 py-1.5 text-sm transition-colors",
              avatarMode === "upload"
                ? "border-primary bg-primary/10 text-foreground"
                : "border-border text-muted-foreground hover:text-foreground",
            )}
          >
            {t("avatarUploadTab")}
          </button>
          <button
            type="button"
            onClick={() => setAvatarMode("url")}
            className={cn(
              "rounded-lg border px-3 py-1.5 text-sm transition-colors",
              avatarMode === "url"
                ? "border-primary bg-primary/10 text-foreground"
                : "border-border text-muted-foreground hover:text-foreground",
            )}
          >
            {t("avatarUrlTab")}
          </button>
        </div>

        {avatarMode === "upload" ? (
          <div className="space-y-2">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="hidden"
              onChange={handleFileChange}
            />
            <Button
              type="button"
              variant="outline"
              disabled={isSaving}
              onClick={() => fileInputRef.current?.click()}
            >
              {t("avatarUploadButton")}
            </Button>
            <p className="text-xs text-muted-foreground">{t("avatarUploadHint")}</p>
          </div>
        ) : (
          <div className="space-y-2">
            <Input
              id="profile-avatar"
              type="url"
              value={avatarUrl}
              onChange={(event) => {
                setAvatarUrl(event.target.value);
                setPreviewBroken(false);
                if (errors.avatarUrl) {
                  setErrors((prev) => ({ ...prev, avatarUrl: undefined }));
                }
              }}
              placeholder={t("avatarPlaceholder")}
              disabled={isSaving}
              aria-invalid={Boolean(errors.avatarUrl)}
              className={cn(errors.avatarUrl && "border-destructive focus-visible:ring-destructive/30")}
            />
            <FieldError message={errors.avatarUrl} />
          </div>
        )}
      </div>

      <Button type="submit" disabled={isSaving}>
        {t("save")}
      </Button>
    </form>
  );
};
