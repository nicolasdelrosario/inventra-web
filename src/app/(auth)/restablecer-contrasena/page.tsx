import type { Metadata } from "next";

import { AuthLayout } from "@/app/(auth)/auth-layout";
import { ResetPasswordForm } from "@/models/auth/components/recovery-forms";

export const metadata: Metadata = {
  title: "Restablecer contraseña",
  robots: { index: false, follow: false },
};

export default function ResetPasswordPage() {
  return (
    <AuthLayout>
      <div className="mb-8 space-y-3">
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
          Restablecer contraseña
        </h1>
      </div>
      <ResetPasswordForm />
    </AuthLayout>
  );
}
