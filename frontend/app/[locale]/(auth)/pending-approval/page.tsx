import { AuthToolbar } from "@/components/features/auth/auth-toolbar";
import { PendingApprovalCard } from "@/components/features/auth/pending-approval-card";

interface PendingApprovalPageProps {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ email?: string }>;
}

export default async function PendingApprovalPage({
  params,
  searchParams,
}: PendingApprovalPageProps) {
  const { locale } = await params;
  const { email } = await searchParams;

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-x-auto bg-gradient-to-br from-background via-card to-muted px-4 py-8 sm:px-6">
      <AuthToolbar />
      <PendingApprovalCard locale={locale} email={email} />
    </div>
  );
}
