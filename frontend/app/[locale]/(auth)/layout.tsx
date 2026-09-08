import { AuthShell } from "@/components/features/auth/auth-shell";
import { AuthToolbar } from "@/components/features/auth/auth-toolbar";

export default function AuthLayout() {
  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-x-auto bg-gradient-to-br from-background via-card to-muted px-4 py-8 sm:px-6">
      <AuthToolbar />
      <AuthShell />
    </div>
  );
}
