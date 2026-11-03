import type { Metadata } from "next";

import { ForgotPasswordForm } from "@/models/auth/components/recovery-forms";

export const metadata: Metadata = {
  title: "Recuperar contraseña",
  robots: { index: false, follow: false },
};

export default function ForgotPasswordPage() {
  return (
    <main className="mx-auto flex min-h-svh w-full max-w-md items-center px-4">
      <section className="w-full space-y-5 rounded-2xl border bg-background p-7 shadow-xl">
        <h1 className="text-2xl font-semibold">Recuperar contraseña</h1>
        <p className="text-sm text-muted-foreground">Ingresa tu correo y, si corresponde, te enviaremos un enlace.</p>
        <ForgotPasswordForm />
      </section>
    </main>
  );
}
