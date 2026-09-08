"use client";

import { LogOut } from "lucide-react";
import { signOut, useSession } from "next-auth/react";
import { useTranslations } from "next-intl";

import { AccentPicker } from "@/components/layout/accent-picker";
import { LocaleToggle } from "@/components/layout/locale-toggle";
import { MobileNav } from "@/components/layout/mobile-nav";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { buttonVariants } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useProfile } from "@/hooks/use-profile";
import { resolveAvatarUrl } from "@/lib/avatar";
import { cn } from "@/lib/utils";

interface HeaderProps {
  locale: string;
}

export const Header = ({ locale }: HeaderProps) => {
  const tAuth = useTranslations("auth");
  const tCommon = useTranslations("common");
  const { data: session } = useSession();
  const { data: profile } = useProfile();

  const displayName = session?.user?.name?.trim();
  const initials = displayName
    ? displayName.slice(0, 2).toUpperCase()
    : (session?.user?.email?.slice(0, 2).toUpperCase() ?? "TF");
  const avatarSrc = resolveAvatarUrl(profile?.avatar_url);

  const handleLogout = async () => {
    await signOut({ callbackUrl: `/${locale}/login` });
  };

  return (
    <header className="flex h-14 items-center justify-between border-b border-border bg-card px-4 sm:px-6">
      <div className="flex items-center gap-2 md:hidden">
        <MobileNav locale={locale} />
        <span className="text-sm font-medium text-muted-foreground">
          {tCommon("appName")}
        </span>
      </div>
      <div className="hidden md:block" />

      <div className="flex items-center gap-2">
        <LocaleToggle locale={locale} />
        <AccentPicker compact />
        <ThemeToggle />

        <DropdownMenu>
          <DropdownMenuTrigger
            className={cn(
              buttonVariants({ variant: "ghost" }),
              "gap-2 px-2",
            )}
          >
            <Avatar className="size-7">
              {avatarSrc ? <AvatarImage src={avatarSrc} alt={displayName ?? ""} /> : null}
              <AvatarFallback className="text-xs">{initials}</AvatarFallback>
            </Avatar>
            <span className="hidden max-w-[160px] truncate text-sm sm:inline">
              {displayName ?? session?.user?.email}
            </span>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-48">
            <DropdownMenuItem onClick={handleLogout}>
              <LogOut className="size-4" />
              {tAuth("logout")}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
};
