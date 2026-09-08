import createMiddleware from "next-intl/middleware";
import { NextResponse } from "next/server";

import { auth } from "@/lib/auth";
import { routing } from "@/i18n/routing";

const intlMiddleware = createMiddleware(routing);

export default auth((request) => {
  const { pathname } = request.nextUrl;

  if (pathname.startsWith("/api")) {
    return NextResponse.next();
  }

  const isLoggedIn = !!request.auth;
  const userRole = request.auth?.user?.role;

  const isAuthPage =
    pathname.includes("/login") ||
    pathname.includes("/register") ||
    pathname.includes("/pending-approval");
  const isAdminRoute = pathname.includes("/admin");
  const isDashboard =
    !isAuthPage &&
    !pathname.startsWith("/api") &&
    !pathname.includes("/login") &&
    !pathname.includes("/register") &&
    !pathname.includes("/pending-approval");

  const locale = routing.locales.find((loc) => pathname.startsWith(`/${loc}`));
  const localePrefix = locale ? `/${locale}` : `/${routing.defaultLocale}`;

  if (!isLoggedIn && isDashboard && !pathname.startsWith("/api")) {
    return NextResponse.redirect(new URL(`${localePrefix}/login`, request.url));
  }

  if (isAdminRoute && (!isLoggedIn || userRole !== "admin")) {
    return NextResponse.redirect(new URL(localePrefix, request.url));
  }

  if (isLoggedIn && isAuthPage) {
    return NextResponse.redirect(new URL(localePrefix, request.url));
  }

  return intlMiddleware(request);
});

export const config = {
  matcher: ["/((?!api|_next|.*\\..*).*)"],
};
