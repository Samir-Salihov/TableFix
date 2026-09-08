"use client";

import { FileSpreadsheet } from "lucide-react";

import { Card, CardContent } from "@/components/ui/card";

interface FilePreviewProps {
  file: File;
  rowCount: number | null;
  rowCountLabel: string;
}

const formatFileSize = (bytes: number): string => {
  if (bytes < 1024) {
    return `${bytes} B`;
  }
  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

export const FilePreview = ({
  file,
  rowCount,
  rowCountLabel,
}: FilePreviewProps) => {
  return (
    <Card className="rounded-xl border bg-card shadow-sm">
      <CardContent className="flex items-center gap-4 p-4">
        <FileSpreadsheet className="size-8 text-primary" />
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium">{file.name}</p>
          <p className="text-xs text-muted-foreground">
            {formatFileSize(file.size)}
            {rowCount !== null ? ` · ${rowCount} ${rowCountLabel}` : ""}
          </p>
        </div>
      </CardContent>
    </Card>
  );
};
