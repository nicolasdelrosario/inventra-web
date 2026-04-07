"use client";

import * as React from "react";

import { TagsSelector } from "@/app/(protected)/dashboard/components/tags-selector";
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
import { useCategories } from "@/models/categories/queries";

type Props = {
  form: CategoryForm;
  children: React.ReactNode;
  excludeId?: string;
};

export function CategoryForm({ form, children, excludeId }: Props) {
  const { data: categories } = useCategories();

  const parentOptions = categories?.filter((c) => c.id !== excludeId) ?? [];

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        e.stopPropagation();
        form.handleSubmit();
      }}
      className="flex flex-col gap-4 overflow-y-auto px-4"
    >
      <FieldGroup>
        <form.Field name="name">
          {(field) => {
            const hasError = field.state.meta.errors.length > 0;
            return (
              <Field data-invalid={hasError}>
                <FieldLabel>Nombre</FieldLabel>
                <Input
                  value={field.state.value}
                  onChange={(e) => field.handleChange(e.target.value)}
                  onBlur={field.handleBlur}
                  placeholder="Nombre de la categoría"
                />
                {hasError && <FieldError errors={field.state.meta.errors} />}
              </Field>
            );
          }}
        </form.Field>

        <form.Field name="description">
          {(field) => {
            const hasError = field.state.meta.errors.length > 0;
            return (
              <Field data-invalid={hasError}>
                <FieldLabel>Descripción</FieldLabel>
                <Input
                  value={field.state.value ?? ""}
                  onChange={(e) => field.handleChange(e.target.value)}
                  onBlur={field.handleBlur}
                  placeholder="Descripción opcional"
                />
                {hasError && <FieldError errors={field.state.meta.errors} />}
              </Field>
            );
          }}
        </form.Field>

        <form.Field name="parentId">
          {(field) => {
            const hasError = field.state.meta.errors.length > 0;
            return (
              <Field data-invalid={hasError}>
                <FieldLabel>Categoría padre</FieldLabel>
                <Select
                  value={field.state.value ?? "none"}
                  onValueChange={(v) =>
                    field.handleChange(v === "none" ? null : v)
                  }
                >
                  <SelectTrigger onBlur={field.handleBlur}>
                    <SelectValue placeholder="Sin categoría padre" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">Sin categoría padre</SelectItem>
                    {parentOptions.map((cat) => (
                      <SelectItem key={cat.id} value={cat.id}>
                        {cat.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {hasError && <FieldError errors={field.state.meta.errors} />}
              </Field>
            );
          }}
        </form.Field>

        <form.Field name="tagIds">
          {(field) => {
            const hasError = field.state.meta.errors.length > 0;

            return (
              <Field data-invalid={hasError}>
                <FieldLabel>Tags</FieldLabel>

                <TagsSelector
                  value={field.state.value ?? []}
                  onChange={field.handleChange}
                />

                {hasError && <FieldError errors={field.state.meta.errors} />}
              </Field>
            );
          }}
        </form.Field>

        <form.Field name="isActive">
          {(field) => (
            <Field className="flex flex-row items-center justify-between rounded-lg border p-3">
              <div className="space-y-0.5">
                <FieldLabel>Categoría activa</FieldLabel>
                <FieldDescription>
                  Las categorías inactivas no aparecerán al crear productos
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
