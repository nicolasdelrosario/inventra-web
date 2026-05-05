import { NuqsAdapter } from "nuqs/adapters/next/app";

import { AuthProvider } from "@/components/providers/auth-provider";
import { QueryProvider } from "@/components/providers/query-provider";
import { ThemeProvider } from "@/components/providers/theme-provider";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { env } from "@/env.mjs";

import { TanstackDevtoolsProvider } from "./tanstack-devtools-provider";

type Props = {
  children: React.ReactNode;
};

export function Providers({ children }: Props) {
  return (
    <QueryProvider>
      <ThemeProvider>
        <AuthProvider>
          <TooltipProvider>
            <NuqsAdapter>
              {env.NODE_ENV !== "production" && <TanstackDevtoolsProvider />}
              <Toaster />
              {children}
            </NuqsAdapter>
          </TooltipProvider>
        </AuthProvider>
      </ThemeProvider>
    </QueryProvider>
  );
}
