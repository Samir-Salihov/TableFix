"use client";

import {
  BookOpen,
  ChevronLeft,
  ChevronRight,
  FileStack,
  History,
  LayoutDashboard,
  Settings,
  Shield,
  Upload,
  Webhook,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSession } from "next-auth/react";
import { useTranslations } from "next-intl";

import { useSidebarCollapsed } from "@/hooks/use-sidebar-collapsed";
import { cn } from "@/lib/utils";

const navItems = [
  { href: "", icon: LayoutDashboard, labelKey: "dashboard" as const },
  { href: "/upload", icon: Upload, labelKey: "upload" as const },
  { href: "/history", icon: History, labelKey: "history" as const },
  { href: "/templates", icon: FileStack, labelKey: "templates" as const },
  { href: "/webhooks", icon: Webhook, labelKey: "webhooks" as const },
  { href: "/onboarding", icon: BookOpen, labelKey: "onboarding" as const },
  { href: "/settings", icon: Settings, labelKey: "settings" as const },
];

interface SidebarProps {
  locale: string;
}

export const Sidebar = ({ locale }: SidebarProps) => {
  const t = useTranslations("nav");
  const tCommon = useTranslations("common");
  const pathname = usePathname();
  const { data: session } = useSession();
  const { collapsed, toggle } = useSidebarCollapsed();

  return (
    <aside
      className={cn(
        "hidden shrink-0 border-r border-border bg-sidebar transition-[width] duration-200 md:flex md:flex-col",
        collapsed ? "w-16" : "w-64",
      )}
    >
      <div className="flex h-14 items-center justify-between border-b border-border px-3">
        {!collapsed ? (
          <span className="truncate px-3 text-lg font-semibold tracking-tight">
            {tCommon("appName")}
          </span>
        ) : null}
        <button
          type="button"
          onClick={toggle}
          className="flex size-8 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-sidebar-accent hover:text-foreground"
          aria-label={collapsed ? t("expandMenu") : t("collapseMenu")}
        >
          {collapsed ? <ChevronRight className="size-4" /> : <ChevronLeft className="size-4" />}
        </button>
      </div>
      <nav className="flex flex-1 flex-col gap-1 p-2">
        {navItems.map((item) => {
          const href = `/${locale}${item.href}`;
          const isActive =
            item.href === ""
              ? pathname === `/${locale}` || pathname === `/${locale}/`
              : pathname.startsWith(href);

          return (
            <Link
              key={item.labelKey}
              href={href}
              title={collapsed ? t(item.labelKey) : undefined}
              className={cn(
                "flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors duration-150",
                collapsed && "justify-center px-2",
                isActive
                  ? "bg-sidebar-accent text-sidebar-accent-foreground"
                  : "text-muted-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
              )}
            >
              <item.icon className="size-4 shrink-0" />
              {!collapsed ? t(item.labelKey) : null}
            </Link>
          );
        })}
        {session?.user?.role === "admin" ? (
          <Link
            href={`/${locale}/admin`}
            title={collapsed ? t("admin") : undefined}
            className={cn(
              "flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors duration-150",
              collapsed && "justify-center px-2",
              pathname.startsWith(`/${locale}/admin`)
                ? "bg-sidebar-accent text-sidebar-accent-foreground"
                : "text-muted-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
            )}
          >
            <Shield className="size-4 shrink-0" />
            {!collapsed ? t("admin") : null}
          </Link>
        ) : null}
      </nav>
    </aside>
  );
};
