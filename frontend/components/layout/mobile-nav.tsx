"use client";

import {
  ArrowLeft,
  BarChart3,
  FileStack,
  History,
  LayoutDashboard,
  Menu,
  ScrollText,
  Settings,
  Shield,
  Upload,
  Users,
  Webhook,
  X,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSession } from "next-auth/react";
import { useTranslations } from "next-intl";
import { useState } from "react";

import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const dashboardItems = [
  { href: "", icon: LayoutDashboard, labelKey: "dashboard" as const },
  { href: "/upload", icon: Upload, labelKey: "upload" as const },
  { href: "/history", icon: History, labelKey: "history" as const },
  { href: "/templates", icon: FileStack, labelKey: "templates" as const },
  { href: "/webhooks", icon: Webhook, labelKey: "webhooks" as const },
  { href: "/settings", icon: Settings, labelKey: "settings" as const },
];

const adminItems = [
  { href: "/admin/users", icon: Users, labelKey: "users" as const },
  { href: "/admin/analytics", icon: BarChart3, labelKey: "analytics" as const },
  { href: "/admin/templates", icon: FileStack, labelKey: "templates" as const },
  { href: "/admin/settings", icon: Settings, labelKey: "settings" as const },
  { href: "/admin/logs", icon: ScrollText, labelKey: "logs" as const },
];

interface MobileNavProps {
  locale: string;
}

export const MobileNav = ({ locale }: MobileNavProps) => {
  const [open, setOpen] = useState(false);
  const t = useTranslations("nav");
  const tAdmin = useTranslations("admin.nav");
  const tCommon = useTranslations("common");
  const pathname = usePathname();
  const { data: session } = useSession();

  const isAdminRoute = pathname.includes("/admin");
  const items = isAdminRoute ? adminItems : dashboardItems;
  const labels = isAdminRoute ? tAdmin : t;

  return (
    <div className="md:hidden">
      <button
        type="button"
        aria-label={open ? "Close menu" : "Open menu"}
        onClick={() => setOpen((value) => !value)}
        className={cn(buttonVariants({ variant: "ghost", size: "icon" }), "size-9")}
      >
        {open ? <X className="size-5" /> : <Menu className="size-5" />}
      </button>

      {open ? (
        <div className="fixed inset-0 z-50 bg-background/80 backdrop-blur-sm">
          <nav className="fixed inset-y-0 left-0 w-72 border-r border-border bg-card p-4 shadow-lg">
            <div className="mb-4 flex items-center justify-between">
              <span className="text-sm font-semibold">
                {isAdminRoute ? tCommon("adminTitle") : tCommon("appName")}
              </span>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className={cn(buttonVariants({ variant: "ghost", size: "icon" }), "size-8")}
              >
                <X className="size-4" />
              </button>
            </div>

            <div className="flex flex-col gap-1">
              {items.map((item) => {
                const href = `/${locale}${item.href}`;
                const isActive = isAdminRoute
                  ? pathname.startsWith(href)
                  : item.href === ""
                    ? pathname === `/${locale}` || pathname === `/${locale}/`
                    : pathname.startsWith(href);

                return (
                  <Link
                    key={item.labelKey}
                    href={href}
                    onClick={() => setOpen(false)}
                    className={cn(
                      "flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors",
                      isActive
                        ? "bg-accent text-accent-foreground"
                        : "text-muted-foreground hover:bg-accent hover:text-accent-foreground",
                    )}
                  >
                    <item.icon className="size-4" />
                    {labels(item.labelKey)}
                  </Link>
                );
              })}

              {!isAdminRoute && session?.user?.role === "admin" ? (
                <Link
                  href={`/${locale}/admin/users`}
                  onClick={() => setOpen(false)}
                  className={cn(
                    "flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors",
                    pathname.startsWith(`/${locale}/admin`)
                      ? "bg-accent text-accent-foreground"
                      : "text-muted-foreground hover:bg-accent hover:text-accent-foreground",
                  )}
                >
                  <Shield className="size-4" />
                  {t("admin")}
                </Link>
              ) : null}

              {isAdminRoute ? (
                <Link
                  href={`/${locale}`}
                  onClick={() => setOpen(false)}
                  className="mt-4 flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-muted-foreground hover:bg-accent hover:text-accent-foreground"
                >
                  <ArrowLeft className="size-4" />
                  {tAdmin("backToApp")}
                </Link>
              ) : null}
            </div>
          </nav>
        </div>
      ) : null}
    </div>
  );
};
