import { useQueryClient } from "@tanstack/react-query";
import { ChevronsUpDown } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Command, CommandEmpty, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useDebouncedCallback } from "@/hooks/use-debounced-callback";
import { useProductOptions } from "@/models/products/queries";

type CatalogOption = { id: string; name: string; sku: string };
type PickerProps = {
  id: string;
  label: "Producto" | "Variante";
  selected?: CatalogOption;
  variants?: CatalogOption[];
  disabled?: boolean;
  errorId?: string;
  onSelect: (id: string) => void;
};

export function MovementCatalogPicker({
  id, label, selected, variants, disabled, errorId, onSelect,
}: PickerProps) {
  const [open, setOpen] = useState(false);

  return (
    <Popover modal open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          id={id}
          type="button"
          variant="outline"
          disabled={disabled}
          aria-invalid={Boolean(errorId) || undefined}
          aria-describedby={[`${id}-selection`, errorId].filter(Boolean).join(" ")}
          className="h-auto min-h-9 min-w-0 justify-between py-2 text-left font-normal whitespace-normal"
        >
          <span id={`${id}-selection`} className="min-w-0 wrap-anywhere">
            {selected ? (
              <>{selected.name} <span className="text-xs text-muted-foreground">· {selected.sku}</span></>
            ) : (
              <span className="text-muted-foreground">Seleccionar {label.toLowerCase()}</span>
            )}
          </span>
          <ChevronsUpDown className="text-muted-foreground" />
        </Button>
      </PopoverTrigger>
      <PopoverContent
        align="start"
        aria-label={`Buscar ${label.toLowerCase()}`}
        className="w-(--radix-popover-trigger-width) max-w-[calc(100vw-1.5rem)] p-0"
      >
        <CatalogSearch
          label={label}
          selected={selected}
          variants={variants}
          onSelect={(optionId) => {
            setOpen(false);
            if (optionId !== selected?.id) onSelect(optionId);
          }}
        />
      </PopoverContent>
    </Popover>
  );
}

function CatalogSearch({
  label, selected, variants, onSelect,
}: Pick<PickerProps, "label" | "selected" | "variants" | "onSelect">) {
  const [term, setTerm] = useState("");
  const [query, setQuery] = useState("");
  const queryClient = useQueryClient();
  const searchProducts = label === "Producto";
  const scheduleQuery = useDebouncedCallback(setQuery, 200);
  const products = useProductOptions({ variables: { q: query }, enabled: searchProducts });
  const awaitingQuery = searchProducts && (term.trim() !== query || products.isPending);
  const queryFailed = searchProducts && !awaitingQuery && products.isError;
  const options = searchProducts ? products.data : variants;

  return (
    <Command label={`Buscar ${label.toLowerCase()}`} shouldFilter={!searchProducts}>
      <CommandInput
        aria-label={`Buscar ${label.toLowerCase()}`}
        placeholder="Buscar por nombre o SKU"
        value={term}
        maxLength={searchProducts ? 200 : undefined}
        onValueChange={(value) => {
          setTerm(value);
          if (searchProducts) scheduleQuery(value.trim());
        }}
      />
      {awaitingQuery && <p role="status" className="p-3 text-sm text-muted-foreground">Buscando productos…</p>}
      {queryFailed && (
        <p role="alert" className="p-3 text-sm text-destructive">
          No se pudieron buscar productos.{" "}
          <button type="button" onClick={() => void products.refetch()} className="underline underline-offset-4">
            Reintentar
          </button>
        </p>
      )}
      <CommandList className="max-h-[min(18rem,max(5rem,calc(var(--radix-popover-content-available-height)-3rem)))]">
        {!awaitingQuery && !queryFailed && (
          <>
            <CommandEmpty role="status">No se encontraron coincidencias.</CommandEmpty>
            {options?.map((option) => (
              <CommandItem
                key={option.id}
                value={option.id}
                keywords={[option.name, option.sku]}
                data-checked={selected?.id === option.id || undefined}
                onSelect={() => {
                  if (searchProducts) {
                    const product = products.data?.find(({ id }) => id === option.id);
                    if (product) queryClient.setQueryData(
                      useProductOptions.getKey({ id: option.id }), (previous) => previous ?? [product]
                    );
                  }
                  onSelect(option.id);
                }}
              >
                <div className="min-w-0 flex-1 wrap-anywhere">
                  <p>{option.name}</p>
                  <p className="text-xs text-muted-foreground">{option.sku}</p>
                </div>
              </CommandItem>
            ))}
          </>
        )}
      </CommandList>
    </Command>
  );
}
