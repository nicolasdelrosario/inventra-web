"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ChevronDown } from "lucide-react";
import { useId, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { getApiErrorMessage } from "@/lib/api-error";
import { api } from "@/lib/eden";
import {
  type ProductCustomFieldDefinition,
  useProductCustomFieldDefinitions,
} from "@/models/custom-fields/queries";

type FieldType = ProductCustomFieldDefinition["fieldType"];

const fieldTypeLabels = {
  text: "Texto",
  number: "Número",
  date: "Fecha",
  boolean: "Sí o no",
} satisfies Record<FieldType, string>;

type DefinitionChange =
  | { action: "create"; name: string; type: FieldType }
  | { action: "rename"; id: string; name: string; type: FieldType }
  | { action: "remove"; id: string };

const messages = {
  create: { success: "Campo agregado", error: "No se pudo agregar el campo" },
  rename: {
    success: "Campo renombrado",
    error: "No se pudo renombrar el campo",
  },
  remove: { success: "Campo eliminado", error: "No se pudo eliminar el campo" },
};

export function CustomFieldDefinitions({
  onRemove,
}: {
  onRemove: (id: string) => void;
}) {
  const {
    data = [],
    isPending: isLoading,
    isError,
    refetch,
  } = useProductCustomFieldDefinitions();
  const client = useQueryClient();
  const formId = useId();
  const [name, setName] = useState("");
  const [type, setType] = useState<FieldType>("text");
  const [names, setNames] = useState<Record<string, string>>({});
  const { mutate, isPending, error, variables } = useMutation({
    mutationFn: async (change: DefinitionChange) => {
      const fields = api.v1["product-custom-fields"];
      const result =
        change.action === "create"
          ? await fields.post({
              name: change.name,
              type: change.type,
              entity: "product",
            })
          : change.action === "rename"
            ? await fields({ id: change.id }).patch({
                name: change.name,
                type: change.type,
              })
            : await fields({ id: change.id }).delete();
      if (result.error)
        throw new Error(
          getApiErrorMessage(result.error, messages[change.action].error)
        );
    },
    onSuccess: async (_, change) => {
      if (change.action === "remove") onRemove(change.id);
      await client.invalidateQueries({
        queryKey: useProductCustomFieldDefinitions.getKey(),
      });
      if (change.action === "create") {
        setName("");
      } else {
        setNames((current) => {
          const next = { ...current };
          delete next[change.id];
          return next;
        });
      }
      toast.success(messages[change.action].success);
    },
  });

  const creating = variables?.action === "create";
  const errorMessage =
    error && variables
      ? error instanceof TypeError
        ? messages[variables.action].error
        : error.message
      : undefined;

  return (
    <Collapsible className="min-w-0 rounded-lg border">
      <CollapsibleTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          className="group w-full justify-between px-3"
        >
          Administrar campos personalizados
          <ChevronDown className="transition-transform group-aria-expanded:rotate-180" />
        </Button>
      </CollapsibleTrigger>
      <CollapsibleContent className="grid min-w-0 gap-4 border-t p-3">
        <form
          aria-busy={isPending && creating}
          className="grid min-w-0 gap-3"
          onSubmit={(event) => {
            event.preventDefault();
            if (name.trim() && !isPending)
              mutate({ action: "create", name: name.trim(), type });
          }}
        >
          <Field>
            <FieldLabel htmlFor={formId + "-name"}>Nombre del campo</FieldLabel>
            <Input
              id={formId + "-name"}
              value={name}
              required
              maxLength={100}
              disabled={isPending}
              onChange={(event) => setName(event.target.value)}
            />
          </Field>
          <Field>
            <FieldLabel htmlFor={formId + "-type"}>Tipo de campo</FieldLabel>
            <Select
              value={type}
              onValueChange={(value) => setType(value as FieldType)}
              disabled={isPending}
            >
              <SelectTrigger id={formId + "-type"}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {Object.entries(fieldTypeLabels).map(([value, label]) => (
                  <SelectItem key={value} value={value}>
                    {label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <Button
            type="submit"
            size="sm"
            className="justify-self-start"
            disabled={isPending || !name.trim()}
          >
            {isPending && creating ? "Agregando…" : "Agregar campo"}
          </Button>
          {creating && errorMessage && <FieldError>{errorMessage}</FieldError>}
        </form>

        {isLoading && (
          <p role="status" className="text-sm text-muted-foreground">
            Cargando campos…
          </p>
        )}
        {isError && (
          <div className="flex flex-wrap items-center gap-2">
            <FieldError>No se pudieron cargar los campos.</FieldError>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => void refetch()}
            >
              Reintentar
            </Button>
          </div>
        )}
        {data.length > 0 && (
          <ul className="min-w-0 divide-y border-t">
            {data.map((field) => {
              const inputId = formId + "-" + field.id;
              const draft = names[field.id] ?? field.name;
              const active =
                variables?.action !== "create" && variables?.id === field.id;
              return (
                <li key={field.id}>
                  <form
                    className="grid min-w-0 gap-2 py-3"
                    aria-busy={isPending && active}
                    onSubmit={(event) => {
                      event.preventDefault();
                      const name = draft.trim();
                      if (name && name !== field.name && !isPending) {
                        mutate({
                          action: "rename",
                          id: field.id,
                          name,
                          type: field.fieldType,
                        });
                      }
                    }}
                  >
                    <FieldLabel htmlFor={inputId} className="sr-only">
                      Nombre de {field.name}
                    </FieldLabel>
                    <span className="text-xs text-muted-foreground">
                      {fieldTypeLabels[field.fieldType]}
                    </span>
                    <Input
                      id={inputId}
                      value={draft}
                      required
                      maxLength={100}
                      disabled={isPending}
                      onChange={(event) =>
                        setNames((current) => ({
                          ...current,
                          [field.id]: event.target.value,
                        }))
                      }
                    />
                    <div className="flex flex-wrap gap-2">
                      <Button
                        type="submit"
                        variant="outline"
                        size="sm"
                        aria-label={"Renombrar " + field.name}
                        disabled={
                          isPending ||
                          !draft.trim() ||
                          draft.trim() === field.name
                        }
                      >
                        {isPending && active && variables.action === "rename"
                          ? "Renombrando…"
                          : "Renombrar"}
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        aria-label={"Eliminar " + field.name}
                        disabled={isPending}
                        onClick={() =>
                          mutate({ action: "remove", id: field.id })
                        }
                      >
                        {isPending && active && variables.action === "remove"
                          ? "Eliminando…"
                          : "Eliminar"}
                      </Button>
                    </div>
                    {active && errorMessage && (
                      <FieldError>{errorMessage}</FieldError>
                    )}
                  </form>
                </li>
              );
            })}
          </ul>
        )}
      </CollapsibleContent>
    </Collapsible>
  );
}
