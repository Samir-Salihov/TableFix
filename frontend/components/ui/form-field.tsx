import { FieldError } from "@/components/ui/field-error";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

interface FormFieldProps {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  error?: string | null;
  type?: string;
  placeholder?: string;
  disabled?: boolean;
  className?: string;
}

export const FormField = ({
  id,
  label,
  value,
  onChange,
  error,
  type = "text",
  placeholder,
  disabled,
  className,
}: FormFieldProps) => (
  <div className={cn("space-y-2", className)}>
    <Label htmlFor={id}>{label}</Label>
    <Input
      id={id}
      type={type}
      value={value}
      onChange={(event) => onChange(event.target.value)}
      placeholder={placeholder}
      disabled={disabled}
      aria-invalid={Boolean(error)}
      className={cn(error && "border-destructive focus-visible:ring-destructive/30")}
    />
    <FieldError message={error} />
  </div>
);
