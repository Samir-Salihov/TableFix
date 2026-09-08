"use client";

import { Plus, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { AssigneeInput } from "@/types/campaign";

interface AssigneeFormProps {
  assignees: AssigneeInput[];
  onChange: (assignees: AssigneeInput[]) => void;
  label: string;
  addLabel: string;
  namePlaceholder: string;
  emailPlaceholder: string;
  disabled?: boolean;
}

export const AssigneeForm = ({
  assignees,
  onChange,
  label,
  addLabel,
  namePlaceholder,
  emailPlaceholder,
  disabled = false,
}: AssigneeFormProps) => {
  const updateAssignee = (
    index: number,
    field: keyof AssigneeInput,
    value: string,
  ) => {
    const next = [...assignees];
    next[index] = { ...next[index], [field]: value };
    onChange(next);
  };

  const addAssignee = () => {
    onChange([...assignees, { name: "", email: "" }]);
  };

  const removeAssignee = (index: number) => {
    onChange(assignees.filter((_, itemIndex) => itemIndex !== index));
  };

  return (
    <div className="space-y-3">
      <Label>{label}</Label>
      <div className="space-y-2">
        {assignees.map((assignee, index) => (
          <div key={`assignee-${index}`} className="flex flex-col gap-2 sm:flex-row">
            <Input
              value={assignee.name}
              placeholder={namePlaceholder}
              disabled={disabled}
              onChange={(event) => updateAssignee(index, "name", event.target.value)}
            />
            <Input
              value={assignee.email}
              placeholder={emailPlaceholder}
              type="email"
              disabled={disabled}
              onChange={(event) => updateAssignee(index, "email", event.target.value)}
            />
            {assignees.length > 1 ? (
              <Button
                type="button"
                variant="outline"
                size="icon"
                disabled={disabled}
                onClick={() => removeAssignee(index)}
              >
                <X className="size-4" />
              </Button>
            ) : null}
          </div>
        ))}
      </div>
      <Button
        type="button"
        variant="outline"
        size="sm"
        disabled={disabled}
        onClick={addAssignee}
      >
        <Plus className="size-4" />
        {addLabel}
      </Button>
    </div>
  );
};
