import { redirect } from "next/navigation";

import { AdminSidebar } from "@/components/layout/admin-sidebar";
import { Header } from "@/components/layout/header";
import { AdminPendingReminder } from "@/components/features/admin/admin-pending-reminder";
import { auth } from "@/lib/auth";

interface AdminLayoutProps {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}

export default async function AdminLayout({ children, params }: AdminLayoutProps) {
  const { locale } = await params;
  const session = await auth();

  if (!session?.user || session.user.role !== "admin") {
    redirect(`/${locale}`);
  }

  return (
    <div className="flex min-h-screen">
      <AdminPendingReminder />
      <AdminSidebar locale={locale} />
      <div className="flex min-h-screen flex-1 flex-col">
        <Header locale={locale} />
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
          {children}
        </main>
      </div>
    </div>
  );
}
