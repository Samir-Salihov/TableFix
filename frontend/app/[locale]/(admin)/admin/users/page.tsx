"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";

import { UsersTable } from "@/components/features/admin/users-table";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useAdminUserMutations, useAdminUsers } from "@/hooks/use-admin-users";
import type { ApprovalStatus } from "@/types/user";
import { cn } from "@/lib/utils";

type UserTab = "pending" | "all" | "blocked";

const tabStatus: Record<UserTab, ApprovalStatus | undefined> = {
  pending: "pending",
  all: undefined,
  blocked: "rejected",
};

export default function AdminUsersPage() {
  const t = useTranslations("admin.users");
  const [search, setSearch] = useState("");
  const [tab, setTab] = useState<UserTab>("pending");

  const status = tabStatus[tab];
  const { data, isLoading, isError, refetch } = useAdminUsers(search, status);
  const { roleMutation, blockMutation, approveMutation, rejectMutation, fetchPassword } =
    useAdminUserMutations();

  const users = data?.data.items ?? [];
  const isUpdating =
    roleMutation.isPending ||
    blockMutation.isPending ||
    approveMutation.isPending ||
    rejectMutation.isPending;

  const tabs: { id: UserTab; label: string }[] = [
    { id: "pending", label: t("tabPending") },
    { id: "all", label: t("tabAll") },
    { id: "blocked", label: t("tabBlocked") },
  ];

  return (
    <div className="space-y-8">
      <div className="space-y-2">
        <h1 className="text-3xl font-bold tracking-tight">{t("title")}</h1>
        <p className="text-muted-foreground">{t("subtitle")}</p>
      </div>

      <div className="flex flex-wrap gap-2">
        {tabs.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={cn(
              "rounded-lg border px-4 py-2 text-sm transition-colors",
              tab === item.id
                ? "border-primary bg-primary/10 text-foreground"
                : "border-border text-muted-foreground hover:text-foreground",
            )}
          >
            {item.label}
          </button>
        ))}
      </div>

      <Card className="rounded-xl border bg-card shadow-sm">
        <CardHeader>
          <CardTitle className="text-xl font-semibold">{t("listTitle")}</CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? <Skeleton className="h-48 w-full" /> : null}
          {isError ? (
            <div className="flex items-center justify-between rounded-lg border border-border p-4">
              <p className="text-sm text-muted-foreground">{t("loadError")}</p>
              <Button variant="outline" size="sm" onClick={() => void refetch()}>
                {t("retry")}
              </Button>
            </div>
          ) : null}
          {!isLoading && !isError ? (
            <UsersTable
              users={users}
              search={search}
              onSearchChange={setSearch}
              isUpdating={isUpdating}
              showApprovalActions={tab === "pending"}
              onToggleRole={(userId, role) => roleMutation.mutate({ userId, role })}
              onToggleBlock={(userId, is_blocked) =>
                blockMutation.mutate({ userId, is_blocked })
              }
              onApprove={(userId) => approveMutation.mutate(userId)}
              onReject={(userId) => rejectMutation.mutate(userId)}
              onFetchPassword={fetchPassword}
            />
          ) : null}
        </CardContent>
      </Card>
    </div>
  );
}
