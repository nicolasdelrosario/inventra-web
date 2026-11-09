import type { Metadata } from "next";

import { AuthLayout } from "@/app/(auth)/auth-layout";
import { ForgotPasswordForm } from "@/models/auth/components/recovery-forms";

export const metadata: Metadata = {
  title: "Recuperar contraseña",
  robots: { index: false, follow: false },
};

export default function ForgotPasswordPage() {
  return (
    <AuthLayout>
      <div className="mb-8 space-y-3">
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
          Recuperar contraseña
        </h1>
        <p className="max-w-md leading-7 text-muted-foreground">
          Ingresa tu correo y, si corresponde, te enviaremos un enlace.
        </p>
      </div>
      <ForgotPasswordForm />
    </AuthLayout>
  );
}
