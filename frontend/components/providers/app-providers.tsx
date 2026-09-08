"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { SessionProvider } from "next-auth/react";
import { NextIntlClientProvider } from "next-intl";
import { useState } from "react";
import { AccentApplier } from "@/components/providers/accent-applier";
import { BrutalistToaster } from "@/components/ui/brutalist-toaster";
import { timeZone } from "@/i18n/routing";

interface AppProvidersProps {
  children: React.ReactNode;
  locale: string;
  messages: Record<string, unknown>;
}

export const AppProviders = ({
  children,
  locale,
  messages,
}: AppProvidersProps) => {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 60_000,
            refetchOnWindowFocus: false,
          },
        },
      }),
  );

  return (
    <SessionProvider refetchInterval={5 * 60} refetchOnWindowFocus>
      <QueryClientProvider client={queryClient}>
        <NextIntlClientProvider
          locale={locale}
          messages={messages}
          timeZone={timeZone}
        >
          <AccentApplier>{children}</AccentApplier>
          <BrutalistToaster />
        </NextIntlClientProvider>
      </QueryClientProvider>
    </SessionProvider>
  );
};
