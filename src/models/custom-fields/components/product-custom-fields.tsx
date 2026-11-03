"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export type ProductCustomFieldDefinition = {
  id: string;
  name: string;
  type: "text" | "number" | "date" | "boolean";
};

export type ProductCustomFieldValue = string | number | boolean;

export function parseProductCustomFieldNumberDraft(value: string) {
  if (value === "") return undefined;
  if (!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(value)) {
    return value;
  }

  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : value;
}

type Props = {
  resetKey: string | number;
  definitions: ProductCustomFieldDefinition[];
  values: Record<string, ProductCustomFieldValue | undefined>;
  onChange: (id: string, value: ProductCustomFieldValue | undefined) => void;
  errors?: Record<string, string | undefined>;
};

export function ProductCustomFields({
  resetKey,
  ...props
}: Props) {
  return <ProductCustomFieldsInner key={resetKey} {...props} />;
}

function ProductCustomFieldsInner({
  definitions,
  values,
  onChange,
  errors = {},
}: Omit<Props, "resetKey">) {
  const [numberDrafts, setNumberDrafts] = useState<Record<string, string>>({});

  if (definitions.length === 0) return null;

  return (
    <FieldGroup>
      {definitions.map((definition) => {
        const error = errors[definition.id];
        const errorId = `${definition.id}-error`;
        const value = values[definition.id];

        return (
          <Field key={definition.id} data-invalid={Boolean(error)}>
            <FieldLabel htmlFor={`custom-field-${definition.id}`}>
              {definition.name}
            </FieldLabel>
            {definition.type === "boolean" ? (
              <Select
                value={value === undefined ? "unset" : String(value)}
                onValueChange={(next) =>
                  onChange(
                    definition.id,
                    next === "unset" ? undefined : next === "true"
                  )
                }
              >
                <SelectTrigger
                  id={`custom-field-${definition.id}`}
                  aria-invalid={Boolean(error)}
                  aria-describedby={error ? errorId : undefined}
                >
                  <SelectValue placeholder="Sin valor" />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    <SelectItem value="unset">Sin valor</SelectItem>
                    <SelectItem value="true">Sí</SelectItem>
                    <SelectItem value="false">No</SelectItem>
                  </SelectGroup>
                </SelectContent>
              </Select>
            ) : definition.type === "number" ? (
              <Input
                id={`custom-field-${definition.id}`}
                type="text"
                inputMode="decimal"
                value={
                  numberDrafts[definition.id] ??
                  (value === undefined ? "" : String(value))
                }
                aria-invalid={Boolean(error)}
                aria-describedby={error ? errorId : undefined}
                onBlur={() =>
                  setNumberDrafts((drafts) => {
                    const draft = drafts[definition.id];
                    if (
                      draft !== undefined &&
                      draft !== "" &&
                      typeof parseProductCustomFieldNumberDraft(draft) === "string"
                    ) {
                      return drafts;
                    }

                    const next = { ...drafts };
                    delete next[definition.id];
                    return next;
                  })
                }
                onChange={(event) => {
                  const next = event.target.value;
                  setNumberDrafts((drafts) => ({
                    ...drafts,
                    [definition.id]: next,
                  }));
                  if (next === "") {
                    onChange(definition.id, undefined);
                  } else {
                    onChange(
                      definition.id,
                      parseProductCustomFieldNumberDraft(next)
                    );
                  }
                }}
              />
            ) : (
              <Input
                id={`custom-field-${definition.id}`}
                type={definition.type === "text" ? "text" : "date"}
                value={value === undefined ? "" : String(value)}
                aria-invalid={Boolean(error)}
                aria-describedby={error ? errorId : undefined}
                onChange={(event) => {
                  const next = event.target.value;
                  onChange(
                    definition.id,
                    next === "" && definition.type === "date"
                      ? undefined
                      : next
                  );
                }}
              />
            )}
            {definition.type === "text" && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => onChange(definition.id, undefined)}
                aria-label={`Quitar valor de ${definition.name}`}
              >
                Quitar valor
              </Button>
            )}
            {error && (
              <FieldError id={errorId}>{error}</FieldError>
            )}
          </Field>
        );
      })}
    </FieldGroup>
  );
}
