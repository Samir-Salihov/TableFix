"use client";

import { Eye, EyeOff } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { AdminUser } from "@/types/admin";
import type { ApprovalStatus, UserRole } from "@/types/user";

interface UsersTableProps {
  users: AdminUser[];
  search: string;
  onSearchChange: (value: string) => void;
  onToggleRole: (userId: string, role: UserRole) => void;
  onToggleBlock: (userId: string, isBlocked: boolean) => void;
  onApprove?: (userId: string) => void;
  onReject?: (userId: string) => void;
  onFetchPassword?: (userId: string) => Promise<string>;
  showApprovalActions?: boolean;
  isUpdating?: boolean;
}

export const UsersTable = ({
  users,
  search,
  onSearchChange,
  onToggleRole,
  onToggleBlock,
  onApprove,
  onReject,
  onFetchPassword,
  showApprovalActions = false,
  isUpdating = false,
}: UsersTableProps) => {
  const t = useTranslations("admin.users");
  const [visiblePasswords, setVisiblePasswords] = useState<Record<string, string>>({});
  const [loadingPassword, setLoadingPassword] = useState<string | null>(null);

  const togglePassword = async (user: AdminUser) => {
    if (visiblePasswords[user.id]) {
      setVisiblePasswords((prev) => {
        const next = { ...prev };
        delete next[user.id];
        return next;
      });
      return;
    }
    if (!onFetchPassword || !user.has_stored_password) {
      return;
    }
    setLoadingPassword(user.id);
    try {
      const password = await onFetchPassword(user.id);
      setVisiblePasswords((prev) => ({ ...prev, [user.id]: password }));
    } finally {
      setLoadingPassword(null);
    }
  };

  const statusBadge = (user: AdminUser) => {
    if (user.approval_status === "pending") {
      return <Badge className="bg-amber-500/15 text-amber-700 dark:text-amber-300">{t("statusPending")}</Badge>;
    }
    if (user.approval_status === "rejected" || user.is_blocked) {
      return <Badge variant="destructive">{t("statusBlocked")}</Badge>;
    }
    return <Badge className="bg-emerald-500/15 text-emerald-700 dark:text-emerald-300">{t("statusActive")}</Badge>;
  };

  return (
    <div className="space-y-4">
      <Input
        value={search}
        onChange={(event) => onSearchChange(event.target.value)}
        placeholder={t("searchPlaceholder")}
      />

      <div className="overflow-x-auto">
        <table className="w-full min-w-[900px] text-sm">
          <thead>
            <tr className="border-b border-border text-left text-muted-foreground">
              <th className="px-3 py-2 font-medium">{t("email")}</th>
              <th className="px-3 py-2 font-medium">{t("name")}</th>
              <th className="px-3 py-2 font-medium">{t("password")}</th>
              <th className="px-3 py-2 font-medium">{t("role")}</th>
              <th className="px-3 py-2 font-medium">{t("tasks")}</th>
              <th className="px-3 py-2 font-medium">{t("lastLogin")}</th>
              <th className="px-3 py-2 font-medium">{t("status")}</th>
              <th className="px-3 py-2 font-medium">{t("actions")}</th>
            </tr>
          </thead>
          <tbody>
            {users.map((user) => (
              <tr key={user.id} className="border-b border-border/50">
                <td className="px-3 py-2 font-mono text-xs">{user.email}</td>
                <td className="px-3 py-2">{user.name}</td>
                <td className="px-3 py-2">
                  {user.has_stored_password ? (
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs">
                        {visiblePasswords[user.id] ?? "••••••••"}
                      </span>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="size-7"
                        disabled={loadingPassword === user.id}
                        onClick={() => void togglePassword(user)}
                      >
                        {visiblePasswords[user.id] ? (
                          <EyeOff className="size-3.5" />
                        ) : (
                          <Eye className="size-3.5" />
                        )}
                      </Button>
                    </div>
                  ) : (
                    <span className="text-xs text-muted-foreground">—</span>
                  )}
                </td>
                <td className="px-3 py-2">
                  <Badge variant={user.role === "admin" ? "default" : "secondary"}>
                    {t(`roles.${user.role}`)}
                  </Badge>
                </td>
                <td className="px-3 py-2">{user.task_count}</td>
                <td className="px-3 py-2 text-xs text-muted-foreground">
                  {user.last_login_at
                    ? new Date(user.last_login_at).toLocaleString()
                    : t("never")}
                </td>
                <td className="px-3 py-2">{statusBadge(user)}</td>
                <td className="px-3 py-2">
                  <div className="flex flex-wrap gap-2">
                    {showApprovalActions && user.approval_status === "pending" ? (
                      <>
                        <Button
                          size="sm"
                          disabled={isUpdating}
                          onClick={() => onApprove?.(user.id)}
                        >
                          {t("approve")}
                        </Button>
                        <Button
                          variant="destructive"
                          size="sm"
                          disabled={isUpdating}
                          onClick={() => onReject?.(user.id)}
                        >
                          {t("reject")}
                        </Button>
                      </>
                    ) : (
                      <>
                        <Button
                          variant="outline"
                          size="sm"
                          disabled={isUpdating}
                          onClick={() =>
                            onToggleRole(
                              user.id,
                              user.role === "admin" ? "user" : "admin",
                            )
                          }
                        >
                          {user.role === "admin" ? t("makeUser") : t("makeAdmin")}
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          disabled={isUpdating}
                          onClick={() => onToggleBlock(user.id, !user.is_blocked)}
                        >
                          {user.is_blocked ? t("unblock") : t("block")}
                        </Button>
                      </>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
