"use client";

import { useRouter } from "next/navigation";
import * as React from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Spinner } from "@/components/ui/spinner";
import { USER_ROLE_LABEL, UserRole } from "@/core/constants";
import { getApiErrorMessage } from "@/lib/api-error";
import { api } from "@/lib/eden";
import { INVITABLE_ROLES } from "@/models/invitations/schemas";

export function InviteMemberSheet() {
  const router = useRouter();
  const [open, setOpen] = React.useState(false);
  const [email, setEmail] = React.useState("");
  const [role, setRole] = React.useState<(typeof INVITABLE_ROLES)[number]>(UserRole.VIEWER);
  const [pending, setPending] = React.useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    try {
      const result = await api.v1.invitations.post({ email, role });
      if (result.error) throw new Error(getApiErrorMessage(result.error, "No se pudo enviar la invitación"));
      toast.success("Invitación enviada");
      setEmail("");
      setOpen(false);
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "No se pudo enviar la invitación");
    } finally {
      setPending(false);
    }
  }

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild><Button>Invitar trabajador</Button></SheetTrigger>
      <SheetContent>
        <SheetHeader><SheetTitle>Invitar trabajador</SheetTitle></SheetHeader>
        <form onSubmit={submit} className="space-y-5 px-4">
          <FieldGroup>
            <Field>
              <FieldLabel htmlFor="invite-email">Correo electrónico</FieldLabel>
              <Input id="invite-email" type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} />
            </Field>
            <Field>
              <FieldLabel htmlFor="invite-role">Rol</FieldLabel>
              <Select value={role} onValueChange={(value) => setRole(value as typeof role)}>
                <SelectTrigger id="invite-role"><SelectValue /></SelectTrigger>
                <SelectContent>{INVITABLE_ROLES.map((value) => <SelectItem key={value} value={value}>{USER_ROLE_LABEL[value]}</SelectItem>)}</SelectContent>
              </Select>
            </Field>
          </FieldGroup>
          <p className="text-sm text-muted-foreground">El enlace será válido durante 7 días.</p>
          <Button type="submit" disabled={pending}>{pending ? <><Spinner /> Enviando…</> : "Enviar invitación"}</Button>
        </form>
      </SheetContent>
    </Sheet>
  );
}
