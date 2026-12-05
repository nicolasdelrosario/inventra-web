"use client";

import { type ReactNode, useId } from "react";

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
import type { MembershipsService } from "@/models/memberships/mvc/service";
import type { WarehouseForm } from "@/models/warehouses/forms";

export type WarehouseMembers = Awaited<ReturnType<typeof MembershipsService.get>>;

type Props = {
  form: WarehouseForm;
  members: WarehouseMembers;
  children: ReactNode;
};

const locationFields = [
  ["address", "Dirección"],
  ["district", "Distrito"],
  ["province", "Provincia"],
  ["department", "Departamento"],
] as const;

export function WarehouseForm({ form, members, children }: Props) {
  const formId = useId();
  const activeId = `${formId}-active`;

  return (
    <form
      noValidate
      onSubmit={async (event) => {
        event.preventDefault();
        event.stopPropagation();
        const element = event.currentTarget;
        await form.handleSubmit();
        element.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
      }}
      className="flex min-h-0 flex-1 flex-col"
    >
      <FieldGroup className="min-h-0 flex-1 gap-4 overflow-y-auto px-4 pt-1 pb-4">
        <form.Field name="name">
          {(field) => {
            const id = `${formId}-name`;
            const hasError = field.state.meta.errors.length > 0;
            return (
              <Field data-invalid={hasError}>
                <FieldLabel htmlFor={id}>Nombre</FieldLabel>
                <Input
                  id={id}
                  required
                  aria-invalid={hasError || undefined}
                  aria-describedby={hasError ? `${id}-error` : undefined}
                  value={field.state.value}
                  onChange={(event) => field.handleChange(event.target.value)}
                  onBlur={field.handleBlur}
                />
                {hasError && <FieldError id={`${id}-error`} errors={field.state.meta.errors} />}
              </Field>
            );
          }}
        </form.Field>

        {locationFields.map(([name, label]) => (
          <form.Field key={name} name={name}>
            {(field) => (
              <Field>
                <FieldLabel htmlFor={`${formId}-${name}`}>{label}</FieldLabel>
                <Input
                  id={`${formId}-${name}`}
                  value={field.state.value ?? ""}
                  onChange={(event) => field.handleChange(event.target.value)}
                  onBlur={field.handleBlur}
                />
              </Field>
            )}
          </form.Field>
        ))}

        <form.Field name="responsibleUserId">
          {(field) => {
            const id = `${formId}-responsible`;
            const current = field.state.value;
            const unavailable = current && !members.some((member) => member.id === current);
            return (
              <Field>
                <FieldLabel htmlFor={id}>Responsable</FieldLabel>
                <Select
                  value={current ?? "none"}
                  onValueChange={(value) => field.handleChange(value === "none" ? null : value)}
                >
                  <SelectTrigger id={id} className="w-full" onBlur={field.handleBlur}>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">Sin responsable</SelectItem>
                    {unavailable && (
                      <SelectItem value={current} disabled>Responsable no disponible</SelectItem>
                    )}
                    {members.map((member) => (
                      <SelectItem key={member.id} value={member.id}>
                        {member.name} {member.paternalLastName}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
            );
          }}
        </form.Field>

        <form.Field name="isActive">
          {(field) => (
            <Field className="flex flex-row items-start justify-between gap-3 rounded-lg border p-3">
              <div className="space-y-0.5">
                <FieldLabel htmlFor={activeId}>Almacén activo</FieldLabel>
                <FieldDescription id={`${activeId}-help`}>
                  Al desactivarlo, deja de estar disponible como destino de nuevas entradas,
                  transferencias y órdenes de compra. Puedes retirar stock y recibir órdenes ya enviadas.
                </FieldDescription>
              </div>
              <Switch
                id={activeId}
                aria-describedby={`${activeId}-help`}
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
