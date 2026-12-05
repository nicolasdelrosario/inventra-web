"use client";

import { type ReactNode, useId } from "react";

import { type AssignedTag, TagsSelector } from "@/app/(protected)/dashboard/components/tags-selector";
import { Button } from "@/components/ui/button";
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
import type { CategoryForm } from "@/models/categories/forms";
import { useCategoryParents } from "@/models/categories/queries";

type Props = {
  form: CategoryForm;
  children: ReactNode;
  categoryId?: string;
  parentName?: string | null;
  assignedTags?: AssignedTag[];
};

export function CategoryForm({ form, children, categoryId, parentName, assignedTags }: Props) {
  const { data, isPending, isError, refetch } = useCategoryParents({ variables: { id: categoryId } });
  const parentOptions = data ?? [];
  const formId = useId();
  const nameId = `${formId}-name`;
  const parentId = `${formId}-parent`;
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
            const hasError = field.state.meta.errors.length > 0;
            return (
              <Field data-invalid={hasError}>
                <FieldLabel htmlFor={nameId}>Nombre</FieldLabel>
                <Input
                  id={nameId}
                  required
                  aria-invalid={hasError || undefined}
                  aria-describedby={hasError ? `${nameId}-error` : undefined}
                  value={field.state.value}
                  onChange={(event) => field.handleChange(event.target.value)}
                  onBlur={field.handleBlur}
                />
                {hasError && <FieldError id={`${nameId}-error`} errors={field.state.meta.errors} />}
              </Field>
            );
          }}
        </form.Field>

        <form.Field name="description">
          {(field) => (
            <Field>
              <FieldLabel htmlFor={`${formId}-description`}>Descripción</FieldLabel>
              <Input
                id={`${formId}-description`}
                value={field.state.value ?? ""}
                onChange={(event) => field.handleChange(event.target.value)}
                onBlur={field.handleBlur}
              />
            </Field>
          )}
        </form.Field>

        <form.Field name="parentId">
          {(field) => {
            const current = field.state.value;
            const unavailable = current && !parentOptions.some((category) => category.id === current);
            return (
              <Field>
                <FieldLabel htmlFor={parentId}>Categoría padre</FieldLabel>
                <Select
                  value={current ?? "none"}
                  onValueChange={(value) => field.handleChange(value === "none" ? null : value)}
                >
                  <SelectTrigger id={parentId} className="w-full" aria-busy={isPending || undefined} onBlur={field.handleBlur}>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">Sin categoría padre</SelectItem>
                    {unavailable && (
                      <SelectItem value={current} disabled>
                        {parentName ?? "Categoría padre"}{data && " (no disponible)"}
                      </SelectItem>
                    )}
                    {parentOptions.map((category) => (
                      <SelectItem key={category.id} value={category.id}>
                        {category.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {isError && (
                  <div className="flex flex-wrap items-center gap-1">
                    <FieldDescription role="status">No se pudieron cargar las categorías padre.</FieldDescription>
                    <Button size="sm" variant="link" type="button" onClick={() => void refetch()}>
                      Reintentar
                    </Button>
                  </div>
                )}
              </Field>
            );
          }}
        </form.Field>

        <form.Field name="tagIds">
          {(field) => (
            <Field>
              <FieldLabel htmlFor={`${formId}-tags`}>Etiquetas</FieldLabel>
              <TagsSelector
                id={`${formId}-tags`}
                assignedTags={assignedTags}
                value={field.state.value ?? []}
                onChange={field.handleChange}
              />
            </Field>
          )}
        </form.Field>

        <form.Field name="isActive">
          {(field) => (
            <Field className="flex flex-row items-start justify-between gap-3 rounded-lg border p-3">
              <div className="space-y-0.5">
                <FieldLabel htmlFor={activeId}>Categoría activa</FieldLabel>
                <FieldDescription id={`${activeId}-help`}>
                  Al desactivarla, deja de aparecer entre las opciones para clasificar productos y categorías.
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
