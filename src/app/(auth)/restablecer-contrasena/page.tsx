import type { Metadata } from "next";

import { ResetPasswordForm } from "@/models/auth/components/recovery-forms";

export const metadata: Metadata = {
  title: "Restablecer contraseña",
  robots: { index: false, follow: false },
};

export default function ResetPasswordPage() {
  return (
    <main className="mx-auto flex min-h-svh w-full max-w-md items-center px-4">
      <section className="w-full space-y-5 rounded-2xl border bg-background p-7 shadow-xl">
        <h1 className="text-2xl font-semibold">Restablecer contraseña</h1>
        <ResetPasswordForm />
      </section>
    </main>
  );
}
