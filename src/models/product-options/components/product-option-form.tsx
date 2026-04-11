"use client";

import { Plus, X } from "lucide-react";
import * as React from "react";

import { TypographySmall } from "@/components/typography";
import { Button } from "@/components/ui/button";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import type { ProductOptionForm } from "@/models/product-options/forms";

type Props = {
  form: ProductOptionForm;
  children: React.ReactNode;
};

export function ProductOptionForm({ form, children }: Props) {
  const [valueInput, setValueInput] = React.useState("");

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
                <FieldLabel>Nombre de la opción</FieldLabel>
                <Input
                  value={field.state.value ?? ""}
                  onChange={(e) => field.handleChange(e.target.value)}
                  onBlur={field.handleBlur}
                  placeholder="Ej: Talla, Color"
                />
                {hasError && <FieldError errors={field.state.meta.errors} />}
              </Field>
            );
          }}
        </form.Field>

        <form.Field name="values">
          {(field) => {
            const hasError = field.state.meta.errors.length > 0;
            const values = field.state.value ?? [];

            const addValue = () => {
              const v = valueInput.trim();
              if (!v || values.includes(v)) return;
              field.handleChange([...values, v]);
              setValueInput("");
            };

            const deleteValue = (v: string) => {
              field.handleChange(values.filter((val) => val !== v));
            };

            return (
              <Field data-invalid={hasError}>
                <FieldLabel>Valores</FieldLabel>
                <FieldDescription>
                  Escribe un valor y presiona Enter o el botón + para agregarlo
                </FieldDescription>
                <div className="flex flex-col gap-2">
                  <div className="flex flex-wrap gap-1.5">
                    {values.map((v) => (
                      <TypographySmall
                        key={v}
                        className="flex items-center gap-1 rounded-full border bg-muted px-2 py-0.5 text-xs"
                      >
                        {v}
                        <button
                          type="button"
                          onClick={() => deleteValue(v)}
                          className="text-muted-foreground hover:text-foreground"
                        >
                          <X className="size-3" />
                        </button>
                      </TypographySmall>
                    ))}
                  </div>
                  <div className="flex items-center gap-2">
                    <Input
                      value={valueInput}
                      onChange={(e) => setValueInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          addValue();
                        }
                      }}
                      placeholder="Nuevo valor"
                      className="h-9"
                    />
                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      onClick={addValue}
                    >
                      <Plus className="size-4" />
                    </Button>
                  </div>
                </div>
                {hasError && <FieldError errors={field.state.meta.errors} />}
              </Field>
            );
          }}
        </form.Field>
      </FieldGroup>

      {children}
    </form>
  );
}
