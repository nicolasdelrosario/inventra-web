"use client";

import { useRouter } from "next/navigation";
import * as React from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { Spinner } from "@/components/ui/spinner";
import { USER_ROLE_LABEL, UserRole } from "@/core/constants";
import { Routes } from "@/core/routes";
import { getApiErrorMessage } from "@/lib/api-error";
import { api } from "@/lib/eden";
import { INVITABLE_ROLES } from "@/models/invitations/schemas";

export function InviteMemberSheet() {
  const router = useRouter();
  const fieldId = React.useId();
  const [open, setOpen] = React.useState(false);
  const [email, setEmail] = React.useState("");
  const [role, setRole] = React.useState<(typeof INVITABLE_ROLES)[number]>(UserRole.VIEWER);
  const [pending, setPending] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  function resetDraft() {
    setEmail("");
    setRole(UserRole.VIEWER);
    setError(null);
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    setError(null);
    setPending(true);
    try {
      const result = await api.v1.invitations.post({ email, role });
      if (result.error) throw new Error(getApiErrorMessage(result.error, "No se pudo enviar la invitación"));
      toast.success("Invitación enviada");
      resetDraft();
      setOpen(false);
      router.push(`${Routes.users.path}?view=invitations`);
      router.refresh();
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "No se pudo enviar la invitación");
    } finally {
      setPending(false);
    }
  }

  return (
    <Sheet open={open} onOpenChange={(next) => {
      if (pending) return;
      if (!next) resetDraft();
      setOpen(next);
    }}>
      <SheetTrigger asChild><Button>Invitar trabajador</Button></SheetTrigger>
      <SheetContent className="data-[side=right]:w-full data-[side=right]:sm:max-w-md">
        <SheetHeader>
          <SheetTitle>Invitar trabajador</SheetTitle>
          <SheetDescription>El enlace será válido durante 7 días.</SheetDescription>
        </SheetHeader>
        <form onSubmit={submit} className="flex min-h-0 flex-col gap-4 overflow-y-auto px-4">
          <FieldGroup>
            <Field>
              <FieldLabel htmlFor={`${fieldId}-email`}>Correo electrónico</FieldLabel>
              <Input
                id={`${fieldId}-email`}
                type="email"
                autoComplete="email"
                required
                readOnly={pending}
                value={email}
                onChange={(event) => setEmail(event.target.value)}
              />
            </Field>
            <Field>
              <FieldLabel htmlFor={`${fieldId}-role`}>Rol</FieldLabel>
              <Select value={role} onValueChange={(value) => setRole(value as typeof role)} disabled={pending}>
                <SelectTrigger id={`${fieldId}-role`}><SelectValue /></SelectTrigger>
                <SelectContent>{INVITABLE_ROLES.map((value) => <SelectItem key={value} value={value}>{USER_ROLE_LABEL[value]}</SelectItem>)}</SelectContent>
              </Select>
            </Field>
          </FieldGroup>
          {error && <FieldError id={`${fieldId}-error`}>{error}</FieldError>}
          <SheetFooter className="px-0 pt-2">
            <SheetClose asChild>
              <Button type="button" variant="outline" disabled={pending}>Cancelar</Button>
            </SheetClose>
            <Button
              type="submit"
              aria-disabled={pending || undefined}
              aria-describedby={error ? `${fieldId}-error` : undefined}
              className="aria-disabled:opacity-50"
            >
              {pending ? <><Spinner aria-hidden="true" /> Enviando…</> : "Enviar invitación"}
            </Button>
          </SheetFooter>
        </form>
      </SheetContent>
    </Sheet>
  );
}
