"use client";

import { Toaster } from "sonner";

export const BrutalistToaster = () => (
  <Toaster
    position="top-right"
    expand
    visibleToasts={4}
    gap={10}
    closeButton
    toastOptions={{
      unstyled: true,
      classNames: {
        toast: "brutalist-toast",
        title: "brutalist-toast__title",
        description: "brutalist-toast__description",
        closeButton: "brutalist-toast__close",
        success: "brutalist-toast--success",
        error: "brutalist-toast--error",
      },
    }}
  />
);
