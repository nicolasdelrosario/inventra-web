"use client";

import { useRouter } from "next/navigation";
import * as React from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Routes } from "@/core/routes";
import { useAuth } from "@/models/auth/queries";

type Invite = { email: string; companyName: string; existingAccount: boolean };

export function InvitationAcceptance({ token }: { token: string }) {
  const router = useRouter();
  const { data: session, isLoading: authLoading } = useAuth();
  const [invitation, setInvitation] = React.useState<Invite | null>(null);
  const [invalid, setInvalid] = React.useState(false);
  const [pending, setPending] = React.useState(false);
  const [values, setValues] = React.useState({ name: "", paternalLastName: "", maternalLastName: "", password: "" });

  React.useEffect(() => {
    if (!token) { setInvalid(true); return; }
    let cancelled = false;
    fetch(`/api/v1/invitations/${encodeURIComponent(token)}`, { cache: "no-store" })
      .then(async (response) => {
        if (!response.ok) throw new Error("invalid");
        return response.json() as Promise<Invite>;
      })
      .then((data) => { if (!cancelled) setInvitation(data); })
      .catch(() => { if (!cancelled) setInvalid(true); });
    return () => { cancelled = true; };
  }, [token]);

  const isExisting = invitation?.existingAccount ?? false;
  const mismatch = session && invitation && session.email.trim().toLowerCase() !== invitation.email;
  const needsAccount = !session && !isExisting;

  async function accept(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    try {
      const response = await fetch(`/api/v1/invitations/${encodeURIComponent(token)}/accept`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(needsAccount ? values : {}),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message ?? "No se pudo aceptar la invitación");
      toast.success("Invitación aceptada");
      router.push(needsAccount ? Routes.login.path : Routes.selectWorkspace.path);
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "No se pudo aceptar la invitación");
    } finally {
      setPending(false);
    }
  }

  if (authLoading || (!invitation && !invalid)) return <p className="text-sm text-muted-foreground">Verificando invitación…</p>;
  if (invalid || !invitation) return <section className="space-y-4"><h1 className="text-2xl font-semibold">Invitación no válida</h1><p className="text-muted-foreground">El enlace no es válido, venció o ya fue utilizado.</p></section>;
  if (mismatch) return <section className="space-y-4"><h1 className="text-2xl font-semibold">Usa el correo invitado</h1><p className="text-muted-foreground">Esta invitación pertenece a {invitation.email}. Cierra sesión e inicia sesión con ese correo.</p></section>;
  if (isExisting && !session) {
    const returnTo = `${Routes.acceptInvitation.path}?token=${encodeURIComponent(token)}`;
    return <section className="space-y-4"><h1 className="text-2xl font-semibold">Invitación a {invitation.companyName}</h1><p className="text-muted-foreground">Inicia sesión con {invitation.email} para aceptar.</p><Button onClick={() => router.push(`${Routes.login.path}?returnTo=${encodeURIComponent(returnTo)}`)}>Iniciar sesión</Button></section>;
  }

  return (
    <section className="space-y-5">
      <div><h1 className="text-2xl font-semibold">Únete a {invitation.companyName}</h1><p className="text-muted-foreground">Invitación para {invitation.email}</p></div>
      <form onSubmit={accept} className="space-y-5">
        {needsAccount && <FieldGroup>
          {(["name", "paternalLastName", "maternalLastName"] as const).map((key) => {
            const label = key === "name" ? "Nombre" : key === "paternalLastName" ? "Apellido paterno" : "Apellido materno";
            return <Field key={key}><FieldLabel htmlFor={`invite-${key}`}>{label}</FieldLabel><Input id={`invite-${key}`} required maxLength={100} autoComplete={key === "name" ? "given-name" : "family-name"} value={values[key]} onChange={(event) => setValues({ ...values, [key]: event.target.value })} /></Field>;
          })}
          <Field><FieldLabel htmlFor="invite-password">Contraseña</FieldLabel><Input id="invite-password" type="password" autoComplete="new-password" minLength={8} maxLength={72} required value={values.password} onChange={(event) => setValues({ ...values, password: event.target.value })} /></Field>
        </FieldGroup>}
        <Button type="submit" disabled={pending}>{pending ? "Aceptando…" : "Aceptar invitación"}</Button>
      </form>
    </section>
  );
}
