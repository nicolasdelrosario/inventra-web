"use client";

import * as React from "react";

import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { USER_ROLE_LABEL, USER_ROLES, UserRole } from "@/core/constants";
import type { CreateMemberForm, MemberForm } from "@/models/memberships/forms";

type Props = {
  form: MemberForm;
  children: React.ReactNode;
  showPassword?: boolean;
};

export function MemberForm({ form, children, showPassword = true }: Props) {
  const f = form as CreateMemberForm;

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        e.stopPropagation();
        f.handleSubmit();
      }}
      className="flex flex-col gap-4 overflow-y-auto px-4"
    >
      <FieldGroup>
        <f.Field name="name">
          {(field) => (
            <Field data-invalid={field.state.meta.errors.length > 0}>
              <FieldLabel>Nombre</FieldLabel>
              <Input
                value={field.state.value}
                onChange={(e) => field.handleChange(e.target.value)}
                onBlur={field.handleBlur}
                placeholder="Nombre"
              />
              <FieldError errors={field.state.meta.errors} />
            </Field>
          )}
        </f.Field>

        <f.Field name="paternalLastName">
          {(field) => (
            <Field data-invalid={field.state.meta.errors.length > 0}>
              <FieldLabel>Apellido paterno</FieldLabel>
              <Input
                value={field.state.value}
                onChange={(e) => field.handleChange(e.target.value)}
                onBlur={field.handleBlur}
                placeholder="Apellido paterno"
              />
              <FieldError errors={field.state.meta.errors} />
            </Field>
          )}
        </f.Field>

        <f.Field name="maternalLastName">
          {(field) => (
            <Field data-invalid={field.state.meta.errors.length > 0}>
              <FieldLabel>Apellido materno</FieldLabel>
              <Input
                value={field.state.value}
                onChange={(e) => field.handleChange(e.target.value)}
                onBlur={field.handleBlur}
                placeholder="Apellido materno"
              />
              <FieldError errors={field.state.meta.errors} />
            </Field>
          )}
        </f.Field>

        <f.Field name="email">
          {(field) => (
            <Field data-invalid={field.state.meta.errors.length > 0}>
              <FieldLabel>Email</FieldLabel>
              <Input
                value={field.state.value}
                onChange={(e) => field.handleChange(e.target.value)}
                onBlur={field.handleBlur}
                placeholder="Email"
              />
              <FieldError errors={field.state.meta.errors} />
            </Field>
          )}
        </f.Field>

        {showPassword && (
          <f.Field name="password">
            {(field) => (
              <Field data-invalid={field.state.meta.errors.length > 0}>
                <FieldLabel>Contraseña</FieldLabel>
                <Input
                  type="password"
                  value={field.state.value as string}
                  onChange={(e) => field.handleChange(e.target.value)}
                  onBlur={field.handleBlur}
                  placeholder="Contraseña"
                />
                <FieldError errors={field.state.meta.errors} />
              </Field>
            )}
          </f.Field>
        )}

        <f.Field name="role">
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
        </f.Field>

        <f.Field name="isActive">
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
        </f.Field>
      </FieldGroup>

      {children}
    </form>
  );
}
