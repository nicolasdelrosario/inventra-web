import type { Metadata } from "next";
import { headers } from "next/headers";
import Link from "next/link";

import { AuthLayout } from "@/app/(auth)/auth-layout";
import { Button } from "@/components/ui/button";
import { Routes } from "@/core/routes";
import { getSession } from "@/lib/dal";
import { LoginForm } from "@/models/auth/components/login-form";
import { trustedClientIp } from "@/models/auth/trusted-client-ip";

export const metadata: Metadata = {
  title: "Iniciar sesión",
  description: "Accede al espacio de trabajo de tu empresa en Inventra.",
};

export default async function Page({ searchParams }: { searchParams: Promise<{ returnTo?: string }> }) {
  const [{ returnTo }, requestHeaders] = await Promise.all([searchParams, headers()]);
  const canStartDemo = Boolean(trustedClientIp({ headers: requestHeaders })) && !(await getSession());

  return (
    <AuthLayout>
      <LoginForm returnTo={returnTo} />
      {canStartDemo && (
        <Button asChild variant="outline" size="lg" className="mt-4 h-11 w-full">
          <Link href={Routes.demo.path} prefetch={false}>Probar la demo</Link>
        </Button>
      )}
    </AuthLayout>
  );
}
