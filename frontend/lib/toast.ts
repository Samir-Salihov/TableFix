import { toast } from "sonner";

export type ToastGroup =
  | "default"
  | "upload"
  | "templates"
  | "webhooks"
  | "profile"
  | "auth"
  | "admin"
  | "campaign"
  | "settings";

const toastId = (group: ToastGroup, variant: "success" | "error") =>
  `${group}:${variant}`;

export const notify = {
  success: (message: string, group: ToastGroup = "default") => {
    toast.success(message, { id: toastId(group, "success") });
  },
  error: (message: string, group: ToastGroup = "default") => {
    toast.error(message, { id: toastId(group, "error") });
  },
};
