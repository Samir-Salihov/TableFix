"use client";

import { Upload } from "lucide-react";
import { useRef, useState } from "react";

import { notify } from "@/lib/toast";
import { cn } from "@/lib/utils";

const ALLOWED_EXTENSIONS = [".xlsx", ".xls", ".html", ".htm"];

interface DropZoneProps {
  onFileSelect: (file: File) => void;
  disabled?: boolean;
  label: string;
  hint: string;
  invalidTypeMessage: string;
}

export const DropZone = ({
  onFileSelect,
  disabled = false,
  label,
  hint,
  invalidTypeMessage,
}: DropZoneProps) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);

  const isAllowed = (file: File) =>
    ALLOWED_EXTENSIONS.some((ext) => file.name.toLowerCase().endsWith(ext));

  const handleFile = (file: File | undefined) => {
    if (!file || disabled) {
      return;
    }
    if (!isAllowed(file)) {
      notify.error(invalidTypeMessage, "upload");
      return;
    }
    onFileSelect(file);
  };

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => inputRef.current?.click()}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          inputRef.current?.click();
        }
      }}
      onDragOver={(event) => {
        event.preventDefault();
        if (!disabled) {
          setIsDragging(true);
        }
      }}
      onDragLeave={() => setIsDragging(false)}
      onDrop={(event) => {
        event.preventDefault();
        setIsDragging(false);
        handleFile(event.dataTransfer.files[0]);
      }}
      className={cn(
        "flex cursor-pointer flex-col items-center justify-center gap-3 rounded-xl border border-dashed bg-card px-6 py-10 text-center transition-all duration-150",
        isDragging
          ? "scale-[1.01] border-primary bg-primary/5"
          : "border-border hover:border-primary hover:bg-muted/30",
        disabled && "pointer-events-none opacity-50",
      )}
    >
      <Upload className="size-8 text-muted-foreground" />
      <div className="space-y-1">
        <p className="text-sm font-medium">{label}</p>
        <p className="text-xs text-muted-foreground">{hint}</p>
      </div>
      <input
        ref={inputRef}
        type="file"
        accept=".xlsx,.xls,.html,.htm"
        className="hidden"
        disabled={disabled}
        onChange={(event) => handleFile(event.target.files?.[0])}
      />
    </div>
  );
};
