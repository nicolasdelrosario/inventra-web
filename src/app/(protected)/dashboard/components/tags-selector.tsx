"use client";

import { Check, Plus, X } from "lucide-react";

import { TypographyMuted } from "@/components/typography";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { colorOptions } from "@/lib/colors";
import { useTags } from "@/models/tags/queries";

type Props = {
  id?: string;
  value: string[];
  onChange: (value: string[]) => void;
};

export function TagsSelector({ id, value, onChange }: Props) {
  const { data, isLoading } = useTags();
  const tags = data ?? [];

  const toggle = (id: string) => {
    if (value.includes(id)) {
      onChange(value.filter((v) => v !== id));
    } else {
      onChange([...value, id]);
    }
  };

  const remove = (id: string) => {
    onChange(value.filter((v) => v !== id));
  };

  const selectedTags = tags.filter((t) => value.includes(t.id));

  return (
    <div className="space-y-2">
      <div className="flex min-h-10 flex-wrap items-center gap-2 rounded-md border px-3 py-2">
        {selectedTags.length === 0 && (
          <TypographyMuted className="text-sm">Sin etiquetas</TypographyMuted>
        )}

        {selectedTags.map((tag) => {
          const option = colorOptions.find((o) => o.value === tag.color);

          return (
            <Badge
              key={tag.id}
              variant="outline"
              className="flex items-center gap-1"
            >
              <span
                className={`size-2 rounded-full ${
                  option?.class ?? "bg-tag-gray"
                }`}
              />

              {tag.name}

              <button
                type="button"
                aria-label={`Quitar etiqueta ${tag.name}`}
                onClick={() => remove(tag.id)}
                className="p-1 opacity-70 hover:opacity-100"
              >
                <X className="size-3" />
              </button>
            </Badge>
          );
        })}

        <Popover>
          <PopoverTrigger asChild>
            <Button
              id={id}
              type="button"
              size="sm"
              variant="ghost"
              aria-label="Agregar etiquetas"
              className="h-7 px-2"
            >
              <Plus className="size-4" />
            </Button>
          </PopoverTrigger>

          <PopoverContent className="w-64 p-0" align="start">
            <Command>
              <CommandList>
                <CommandEmpty>
                  {isLoading ? "Cargando..." : "Sin etiquetas"}
                </CommandEmpty>

                <CommandGroup>
                  {tags.map((tag) => {
                    const checked = value.includes(tag.id);

                    const option = colorOptions.find(
                      (o) => o.value === tag.color
                    );

                    return (
                      <CommandItem key={tag.id} onSelect={() => toggle(tag.id)}>
                        <Check
                          className={`mr-2 size-4 ${
                            checked ? "opacity-100" : "opacity-0"
                          }`}
                        />

                        <span
                          className={`mr-2 size-2 rounded-full ${
                            option?.class ?? "bg-tag-gray"
                          }`}
                        />

                        {tag.name}
                      </CommandItem>
                    );
                  })}
                </CommandGroup>
              </CommandList>
            </Command>
          </PopoverContent>
        </Popover>
      </div>
    </div>
  );
}
