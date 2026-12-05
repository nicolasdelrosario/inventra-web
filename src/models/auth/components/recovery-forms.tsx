"use client";

import Link from "next/link";
import { useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Routes } from "@/core/routes";
import { passwordResetConfirmationSchema } from "@/models/auth/schemas";

const genericFailure = "No se pudo completar la solicitud. Inténtalo de nuevo.";
const invalidPassword = "Ingresa una contraseña de al menos 6 caracteres.";

export function ForgotPasswordForm() {
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState(false);
  const submitting = useRef(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting.current) return;
    submitting.current = true;
    setPending(true);
    setMessage("");
    try {
      const email = new FormData(event.currentTarget).get("email");
      const response = await fetch("/api/v1/auth/forgot-password", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email }),
      });
      setMessage(
        response.status === 200
          ? "Si corresponde, recibirás un enlace de recuperación."
          : genericFailure
      );
    } catch {
      setMessage(genericFailure);
    } finally {
      submitting.current = false;
      setPending(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <label htmlFor="recovery-email" className="block text-sm font-medium">
        Correo electrónico
      </label>
      <Input
        id="recovery-email"
        name="email"
        type="email"
        autoComplete="email"
        required
        readOnly={pending}
        className="h-11 rounded-lg"
      />
      <Button className="w-full aria-disabled:opacity-50" size="lg" type="submit" aria-disabled={pending || undefined}>
        {pending ? "Enviando…" : "Enviar enlace"}
      </Button>
      <p aria-live="polite" role="status" className="text-sm">
        {message}
      </p>
      <Link
        className="block text-center text-sm underline"
        href={Routes.login.path}
      >
        Volver a iniciar sesión
      </Link>
    </form>
  );
}

export function ResetPasswordForm() {
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState(false);
  const [completed, setCompleted] = useState(false);
  const submitting = useRef(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting.current || completed) return;
    submitting.current = true;
    const form = event.currentTarget;
    setPending(true);
    setMessage("");
    try {
      const password = new FormData(form).get("password");
      const response = await fetch("/restablecer-contrasena/submit", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ password }),
      });
      if (response.status === 200 && passwordResetConfirmationSchema.safeParse(await response.json()).success) {
        form.reset();
        setCompleted(true);
        setMessage("Contraseña actualizada. Ya puedes iniciar sesión.");
        window.history.replaceState(
          window.history.state,
          "",
          window.location.pathname
        );
      } else if (response.status === 422) {
        setMessage(invalidPassword);
      } else if (response.status === 400 || response.status === 403) {
        setMessage("El enlace no es válido o ha caducado.");
      } else {
        setMessage(genericFailure);
      }
    } catch {
      setMessage(genericFailure);
    } finally {
      submitting.current = false;
      setPending(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <label htmlFor="new-password" className="block text-sm font-medium">
        Nueva contraseña
      </label>
      <Input
        id="new-password"
        name="password"
        type="password"
        autoComplete="new-password"
        minLength={6}
        required
        readOnly={pending || completed}
        aria-invalid={message === invalidPassword || undefined}
        aria-describedby={message === invalidPassword ? "reset-feedback" : undefined}
        className="h-11 rounded-lg"
      />
      <Button className="w-full aria-disabled:opacity-50" size="lg" type="submit" aria-disabled={pending || completed || undefined}>
        {pending ? "Actualizando…" : "Restablecer contraseña"}
      </Button>
      <p id="reset-feedback" aria-live="polite" role="status" className="text-sm">
        {message}
      </p>
      <Link
        className="block text-center text-sm underline"
        href={Routes.login.path}
      >
        Volver a iniciar sesión
      </Link>
    </form>
  );
}
