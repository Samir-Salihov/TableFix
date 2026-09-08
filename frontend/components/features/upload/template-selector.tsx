"use client";

import { useTranslations } from "next-intl";

import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { useTemplates } from "@/hooks/use-templates";

interface TemplateSelectorProps {
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
}

export const TemplateSelector = ({
  value,
  onChange,
  disabled = false,
}: TemplateSelectorProps) => {
  const t = useTranslations("upload");
  const { data: templates, isLoading } = useTemplates();

  if (isLoading) {
    return <Skeleton className="h-8 w-full" />;
  }

  return (
    <div className="space-y-2">
      <Label htmlFor="template-select">{t("templateLabel")}</Label>
      <Select
        id="template-select"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        disabled={disabled}
      >
        <option value="">{t("noTemplate")}</option>
        {templates?.map((template) => (
          <option key={template.id} value={template.id}>
            {template.name}
            {template.is_global ? ` (${t("globalTemplate")})` : ""}
          </option>
        ))}
      </Select>
    </div>
  );
};
