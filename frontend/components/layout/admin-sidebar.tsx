"use client";

import {
  ArrowLeft,
  BarChart3,
  ChevronLeft,
  ChevronRight,
  FileStack,
  ScrollText,
  Settings,
  Users,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";

import { useAdminPendingCount } from "@/hooks/use-admin-users";
import { useSidebarCollapsed } from "@/hooks/use-sidebar-collapsed";
import { cn } from "@/lib/utils";

const navItems = [
  { href: "/admin", icon: BarChart3, labelKey: "overview" as const },
  { href: "/admin/users", icon: Users, labelKey: "users" as const, showBadge: true },
  { href: "/admin/analytics", icon: BarChart3, labelKey: "analytics" as const },
  { href: "/admin/templates", icon: FileStack, labelKey: "templates" as const },
  { href: "/admin/settings", icon: Settings, labelKey: "settings" as const },
  { href: "/admin/logs", icon: ScrollText, labelKey: "logs" as const },
];

interface AdminSidebarProps {
  locale: string;
}

export const AdminSidebar = ({ locale }: AdminSidebarProps) => {
  const t = useTranslations("admin.nav");
  const tCommon = useTranslations("common");
  const pathname = usePathname();
  const { collapsed, toggle } = useSidebarCollapsed();
  const { data: pendingCount = 0 } = useAdminPendingCount();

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
            {tCommon("adminTitle")}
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
            item.href === "/admin"
              ? pathname === href
              : pathname.startsWith(href);
          const showDot = item.showBadge && pendingCount > 0;

          return (
            <Link
              key={item.labelKey}
              href={href}
              title={collapsed ? t(item.labelKey) : undefined}
              className={cn(
                "relative flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors duration-150",
                collapsed && "justify-center px-2",
                isActive
                  ? "bg-sidebar-accent text-sidebar-accent-foreground"
                  : "text-muted-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
              )}
            >
              <item.icon className="size-4 shrink-0" />
              {!collapsed ? t(item.labelKey) : null}
              {showDot ? (
                <span className="absolute top-2 right-2 size-2 rounded-full bg-destructive" />
              ) : null}
            </Link>
          );
        })}
        <Link
          href={`/${locale}`}
          title={collapsed ? t("backToApp") : undefined}
          className={cn(
            "mt-auto flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-muted-foreground transition-colors duration-150 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
            collapsed && "justify-center px-2",
          )}
        >
          <ArrowLeft className="size-4 shrink-0" />
          {!collapsed ? t("backToApp") : null}
        </Link>
      </nav>
    </aside>
  );
};
