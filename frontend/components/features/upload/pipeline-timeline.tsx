"use client";

import { CheckCircle2, Circle, Loader2 } from "lucide-react";
import { useTranslations } from "next-intl";

import { cn } from "@/lib/utils";
import type { PipelineStage } from "@/types/task";

const STAGE_ORDER: PipelineStage[] = [
  "format_review",
  "validating",
  "distributing",
  "ready",
  "drafting",
  "sending",
  "sent",
];

interface PipelineTimelineProps {
  currentStage: PipelineStage;
  isFailed?: boolean;
}

export const PipelineTimeline = ({
  currentStage,
  isFailed = false,
}: PipelineTimelineProps) => {
  const t = useTranslations("pipeline");

  const currentIndex = STAGE_ORDER.indexOf(currentStage);

  return (
    <ol className="space-y-2">
      {STAGE_ORDER.map((stage, index) => {
        const isComplete = index < currentIndex || currentStage === "sent";
        const isCurrent = index === currentIndex && !isFailed;
        const isError = isFailed && index === currentIndex;

        return (
          <li
            key={stage}
            className={cn(
              "flex items-center gap-2 text-sm",
              isComplete && "text-foreground",
              isCurrent && "font-medium text-primary",
              !isComplete && !isCurrent && "text-muted-foreground",
              isError && "text-destructive",
            )}
          >
            {isComplete ? (
              <CheckCircle2 className="size-4 shrink-0" />
            ) : isCurrent ? (
              <Loader2 className="size-4 shrink-0 animate-spin" />
            ) : (
              <Circle className="size-4 shrink-0" />
            )}
            <span>{t(stage)}</span>
          </li>
        );
      })}
    </ol>
  );
};
