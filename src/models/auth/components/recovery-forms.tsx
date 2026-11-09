"use client";

import Link from "next/link";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Routes } from "@/core/routes";

const genericFailure = "No se pudo completar la solicitud. Inténtalo de nuevo.";

export function ForgotPasswordForm() {
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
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
        response.ok
          ? "Si corresponde, recibirás un enlace de recuperación."
          : genericFailure
      );
    } catch {
      setMessage(genericFailure);
    } finally {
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
        disabled={pending}
        className="h-11 rounded-lg"
      />
      <Button className="w-full" size="lg" type="submit" disabled={pending}>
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

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setMessage("");
    try {
      const password = new FormData(event.currentTarget).get("password");
      const response = await fetch("/restablecer-contrasena/submit", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ password }),
      });
      setMessage(
        response.ok
          ? "Contraseña actualizada. Ya puedes iniciar sesión."
          : "El enlace no es válido o ha caducado."
      );
      if (response.ok)
        window.history.replaceState(
          window.history.state,
          "",
          window.location.pathname
        );
    } catch {
      setMessage(genericFailure);
    } finally {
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
        disabled={pending}
        className="h-11 rounded-lg"
      />
      <Button className="w-full" size="lg" type="submit" disabled={pending}>
        {pending ? "Actualizando…" : "Restablecer contraseña"}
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
