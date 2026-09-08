import { cn } from "@/lib/utils";

interface FieldErrorProps {
  message?: string | null;
  className?: string;
}

export const FieldError = ({ message, className }: FieldErrorProps) => {
  if (!message) {
    return null;
  }

  return (
    <p
      className={cn(
        "mt-1 border-l-2 border-destructive pl-2 font-mono text-xs text-destructive",
        className,
      )}
      role="alert"
    >
      {message}
    </p>
  );
};
