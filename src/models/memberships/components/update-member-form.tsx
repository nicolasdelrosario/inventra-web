"use client";

import type { ReactNode } from "react";

import {
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { USER_ROLE_LABEL, USER_ROLES, UserRole } from "@/core/constants";
import type { UpdateMemberForm as UpdateMemberFormState } from "@/models/memberships/forms";

export function UpdateMemberForm({
  form,
  children,
}: {
  form: UpdateMemberFormState;
  children: ReactNode;
}) {
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        event.stopPropagation();
        form.handleSubmit();
      }}
      className="flex flex-col gap-4 overflow-y-auto px-4"
    >
      <FieldGroup>
        <form.Field name="role">
          {(field) => (
            <Field>
              <FieldLabel>Rol</FieldLabel>
              <Select
                value={field.state.value}
                onValueChange={(value: UserRole) => field.handleChange(value)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Selecciona un rol" />
                </SelectTrigger>
                <SelectContent>
                  {USER_ROLES.filter(
                    (role) => role !== UserRole.SUPER_ADMIN
                  ).map((role) => (
                    <SelectItem key={role} value={role}>
                      {USER_ROLE_LABEL[role]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
          )}
        </form.Field>
        <form.Field name="isActive">
          {(field) => (
            <Field className="flex flex-row items-center justify-between rounded-lg border p-3">
              <div className="space-y-0.5">
                <FieldLabel>Miembro activo</FieldLabel>
                <FieldDescription>
                  Los miembros inactivos no pueden acceder al sistema.
                </FieldDescription>
              </div>
              <Switch
                checked={field.state.value}
                onCheckedChange={field.handleChange}
              />
            </Field>
          )}
        </form.Field>
      </FieldGroup>
      {children}
    </form>
  );
}
