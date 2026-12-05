"use client";

import { Check, Plus, X } from "lucide-react";
import { useRef } from "react";

import { TypographyMuted } from "@/components/typography";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { colorOptions } from "@/lib/colors";
import { Permission } from "@/lib/rbac/permissions";
import { useRBACContext } from "@/models/auth/components/rbac-context";
import { useTags } from "@/models/tags/queries";
import type { Tag } from "@/server/db/schema";

export type AssignedTag = Pick<Tag, "id" | "name" | "color" | "isActive">;

type Props = {
  id?: string;
  value: string[];
  onChange: (value: string[]) => void;
  assignedTags?: AssignedTag[];
};

export function TagsSelector({ id, value, onChange, assignedTags = [] }: Props) {
  const { can } = useRBACContext();
  const canRead = can(Permission.READ_TAGS);
  const { data, isPending, isError, isFetching, refetch } = useTags({ enabled: canRead });
  const activeTags = data ?? [];
  const tagsById = new Map([...assignedTags, ...activeTags].map((tag) => [tag.id, tag]));
  const selectedIds = new Set(value);
  const addButton = useRef<HTMLButtonElement>(null);
  const searchInput = useRef<HTMLInputElement>(null);
  const loadingTags = isPending || (isError && isFetching);
  const failed = isError && !isFetching;

  const toggle = (id: string) => {
    onChange(selectedIds.has(id) ? value.filter((current) => current !== id) : [...value, id]);
  };

  return (
    <div className="flex min-h-10 flex-wrap items-center gap-2 rounded-md border px-3 py-2">
      {value.length === 0 && <TypographyMuted className="text-sm">Sin etiquetas</TypographyMuted>}
      {value.map((tagId) => {
        const tag = tagsById.get(tagId);
        const color = colorOptions.find(({ value }) => value === tag?.color);
        const name = tag?.name.trim() || "Etiqueta sin nombre";
        return (
          <Badge key={tagId} variant="outline" className="h-auto max-w-full gap-1.5 whitespace-normal">
            <span aria-hidden="true" className={`size-2 shrink-0 rounded-full ${color?.class ?? "bg-tag-gray"}`} />
            <span className="wrap-anywhere">
              {tag ? name : "Etiqueta no disponible"}
              {tag?.isActive === false && <span className="text-muted-foreground"> · Inactiva</span>}
            </span>
            <Button
              type="button"
              size="icon-xs"
              variant="ghost"
              aria-label={tag ? `Quitar etiqueta ${name}` : "Quitar etiqueta no disponible"}
              onClick={() => {
                toggle(tagId);
                addButton.current?.focus();
              }}
            >
              <X aria-hidden="true" />
            </Button>
          </Badge>
        );
      })}
      {canRead && (
        <Popover>
          <PopoverTrigger asChild>
            <Button ref={addButton} id={id} type="button" size="sm" variant="ghost" aria-label="Agregar etiquetas">
              <Plus aria-hidden="true" />
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-64 max-w-[calc(100vw-2rem)] p-0" align="start">
            <Command label="Buscar etiqueta">
              <CommandInput ref={searchInput} placeholder="Buscar etiqueta" />
              {loadingTags && (
                <p role="status" className="p-3 text-sm text-muted-foreground">Cargando etiquetas…</p>
              )}
              <CommandList>
                {!loadingTags && !failed && (
                  <>
                    <CommandEmpty role="status">
                      {activeTags.length ? "No hay coincidencias." : "No hay etiquetas activas."}
                    </CommandEmpty>
                    <CommandGroup>
                      {activeTags.map((tag) => {
                        const checked = selectedIds.has(tag.id);
                        const color = colorOptions.find(({ value }) => value === tag.color);
                        const name = tag.name.trim() || "Etiqueta sin nombre";
                        return (
                          <CommandItem
                            key={tag.id}
                            value={tag.id}
                            keywords={[name]}
                            aria-label={checked ? `${name}, seleccionada` : name}
                            onSelect={() => toggle(tag.id)}
                          >
                            <Check aria-hidden="true" className={checked ? "opacity-100" : "opacity-0"} />
                            <span aria-hidden="true" className={`size-2 shrink-0 rounded-full ${color?.class ?? "bg-tag-gray"}`} />
                            <span className="wrap-anywhere">{name}</span>
                          </CommandItem>
                        );
                      })}
                    </CommandGroup>
                  </>
                )}
              </CommandList>
            </Command>
            {failed && (
              <div className="grid gap-2 p-3 text-sm">
                <p role="alert" className="text-destructive">No se pudieron cargar las etiquetas.</p>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    searchInput.current?.focus();
                    void refetch();
                  }}
                >
                  Reintentar
                </Button>
              </div>
            )}
          </PopoverContent>
        </Popover>
      )}
    </div>
  );
}
