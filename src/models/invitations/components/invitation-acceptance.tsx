"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import * as React from "react";
import { toast } from "sonner";
import { z } from "zod";

import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Routes } from "@/core/routes";
import type { Session } from "@/core/session";
import { readAuthenticatedSession } from "@/lib/workspace-session";
import { useLogout } from "@/models/auth/queries";

const invitationDetailsSchema = z.object({
  email: z.email(),
  companyName: z.string(),
  existingAccount: z.boolean(),
});

type Verification =
  | { status: "checking" | "retrying" | "invalid" | "unavailable" }
  | { status: "ready"; invitation: z.infer<typeof invitationDetailsSchema>; session: Session | null };

const headingClass = "rounded-sm text-3xl font-semibold tracking-tight wrap-anywhere focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring";
const profileFields = [
  { key: "name", label: "Nombre", autoComplete: "given-name" },
  { key: "paternalLastName", label: "Apellido paterno", autoComplete: "family-name" },
  { key: "maternalLastName", label: "Apellido materno", autoComplete: "family-name" },
] as const;

export function InvitationAcceptance({ token }: { token: string }) {
  const router = useRouter();
  const logout = useLogout(token);
  const [verification, setVerification] = React.useState<Verification>({ status: token ? "checking" : "invalid" });
  const [attempt, setAttempt] = React.useState(0);
  const [pending, setPending] = React.useState(false);
  const [acceptError, setAcceptError] = React.useState<string>();
  const [values, setValues] = React.useState({ name: "", paternalLastName: "", maternalLastName: "", password: "" });
  const headingRef = React.useRef<HTMLHeadingElement>(null);
  const retryRef = React.useRef<HTMLButtonElement>(null);
  const focusResult = React.useRef(false);
  const invitationUrl = `/api/v1/invitations/${encodeURIComponent(token)}`;
  const returnTo = `${Routes.acceptInvitation.path}?${new URLSearchParams({ token })}`;

  React.useEffect(() => {
    if (!token) return;
    const controller = new AbortController();
    const { signal } = controller;

    function finish(result: Verification) {
      if (signal.aborted) return;
      focusResult.current = result.status !== "unavailable" && retryRef.current !== null && retryRef.current === document.activeElement;
      setVerification(result);
    }

    async function verify() {
      try {
        const response = await fetch(invitationUrl, { cache: "no-store", signal });
        if ([400, 404, 422].includes(response.status)) {
          finish({ status: "invalid" });
          return;
        }
        if (!response.ok) {
          finish({ status: "unavailable" });
          return;
        }
        const invitation = invitationDetailsSchema.parse(await response.json());
        const session = await readAuthenticatedSession(signal);
        finish({ status: "ready", invitation, session });
      } catch {
        finish({ status: "unavailable" });
      }
    }

    void verify();
    return () => controller.abort();
  }, [attempt, invitationUrl, token]);

  React.useEffect(() => {
    if (!focusResult.current) return;
    focusResult.current = false;
    headingRef.current?.focus();
  }, [verification.status]);

  if (verification.status === "invalid") {
    return (
      <section className="space-y-4">
        <h1 ref={headingRef} tabIndex={-1} className={headingClass}>Invitación no válida</h1>
        <p className="text-muted-foreground">El enlace no está disponible. Pide una nueva invitación al administrador de tu empresa.</p>
        <Button asChild><Link href={Routes.login.path}>Iniciar sesión</Link></Button>
      </section>
    );
  }

  if (verification.status === "unavailable" || verification.status === "retrying") {
    const retrying = verification.status === "retrying";
    return (
      <section className="space-y-4">
        <h1 className={headingClass}>No se pudo verificar la invitación</h1>
        <p className="text-muted-foreground" role="status">
          {retrying ? "Verificando invitación…" : "Vuelve a intentarlo desde este mismo enlace."}
        </p>
        <Button
          ref={retryRef}
          type="button"
          aria-disabled={retrying || undefined}
          className="aria-disabled:opacity-50"
          onClick={() => {
            if (retrying) return;
            setVerification({ status: "retrying" });
            setAttempt((value) => value + 1);
          }}
        >
          {retrying ? "Verificando…" : "Reintentar"}
        </Button>
      </section>
    );
  }

  if (verification.status !== "ready") {
    return <p role="status" className="text-sm text-muted-foreground">Verificando invitación…</p>;
  }

  const { invitation, session } = verification;
  if (session && (session.isDemo || session.email.trim().toLowerCase() !== invitation.email)) {
    return (
      <section className="space-y-4">
        <h1 ref={headingRef} tabIndex={-1} className={headingClass}>Usa el correo invitado</h1>
        <p className="text-muted-foreground wrap-anywhere">Esta invitación pertenece a {invitation.email}.</p>
        {logout.isError && <FieldError id="invitation-logout-error">No se pudo cerrar la sesión. Vuelve a intentarlo.</FieldError>}
        <Button
          type="button"
          aria-disabled={logout.isPending || undefined}
          aria-describedby={logout.isError ? "invitation-logout-error" : undefined}
          className="aria-disabled:opacity-50"
          onClick={() => {
            if (!logout.isPending) logout.mutate();
          }}
        >
          {logout.isPending ? "Cerrando sesión…" : "Cambiar de cuenta"}
        </Button>
      </section>
    );
  }

  if (invitation.existingAccount && !session) {
    return (
      <section className="space-y-4">
        <h1 ref={headingRef} tabIndex={-1} className={headingClass}>Invitación a {invitation.companyName}</h1>
        <p className="text-muted-foreground wrap-anywhere">Inicia sesión con {invitation.email} para aceptar.</p>
        <Button asChild>
          <Link href={{ pathname: Routes.login.path, query: { returnTo } }} prefetch={false}>Iniciar sesión</Link>
        </Button>
      </section>
    );
  }

  const needsAccount = !session;

  async function accept(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    setAcceptError(undefined);
    setPending(true);
    const fallback = "No se pudo aceptar la invitación. Vuelve a intentarlo.";
    try {
      const response = await fetch(`${invitationUrl}/accept`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(needsAccount ? values : {}),
      });
      if (!response.ok) {
        const result = await response.json().catch(() => null);
        setAcceptError(typeof result?.message === "string" ? result.message : fallback);
        return;
      }

      toast.success("Invitación aceptada");
      router.push(needsAccount ? Routes.login.path : Routes.selectWorkspace.path);
      router.refresh();
    } catch {
      setAcceptError(fallback);
    } finally {
      setPending(false);
    }
  }

  return (
    <section className="space-y-5">
      <div className="space-y-2">
        <h1 ref={headingRef} tabIndex={-1} className={headingClass}>Únete a {invitation.companyName}</h1>
        <p className="text-muted-foreground wrap-anywhere">Invitación para {invitation.email}</p>
      </div>
      <form onSubmit={accept} className="space-y-5">
        {needsAccount && (
          <FieldGroup>
            {profileFields.map(({ key, label, autoComplete }) => (
              <Field key={key}>
                <FieldLabel htmlFor={`invite-${key}`}>{label}</FieldLabel>
                <Input
                  id={`invite-${key}`}
                  required
                  maxLength={100}
                  readOnly={pending}
                  autoComplete={autoComplete}
                  value={values[key]}
                  onChange={(event) => setValues({ ...values, [key]: event.target.value })}
                />
              </Field>
            ))}
            <Field>
              <FieldLabel htmlFor="invite-password">Contraseña</FieldLabel>
              <Input
                id="invite-password"
                type="password"
                autoComplete="new-password"
                minLength={8}
                maxLength={72}
                required
                readOnly={pending}
                value={values.password}
                onChange={(event) => setValues({ ...values, password: event.target.value })}
              />
            </Field>
          </FieldGroup>
        )}
        {acceptError && <FieldError id="invitation-accept-error">{acceptError}</FieldError>}
        <Button
          type="submit"
          aria-disabled={pending || undefined}
          aria-describedby={acceptError ? "invitation-accept-error" : undefined}
          className="aria-disabled:opacity-50"
        >
          {pending ? "Aceptando…" : "Aceptar invitación"}
        </Button>
      </form>
    </section>
  );
}
