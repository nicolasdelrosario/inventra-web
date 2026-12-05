import { useQueryClient } from "@tanstack/react-query";
import { ChevronsUpDown } from "lucide-react";
import { useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import {
  Command,
  CommandEmpty,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { useDebouncedCallback } from "@/hooks/use-debounced-callback";
import { useProductOptions } from "@/models/products/queries";

type CatalogReference = {
  id: string;
  name: string;
  sku: string;
  isActive: boolean;
};
export type CatalogOption = CatalogReference & {
  matchedVariant?: CatalogReference | null;
};
type VariantQueryState = {
  isPending: boolean;
  isError: boolean;
  isFetching: boolean;
  refetch: (options?: { cancelRefetch?: boolean }) => Promise<unknown>;
};
type PickerProps = {
  id: string;
  label: "Producto" | "Variante";
  selected?: CatalogOption;
  placeholder?: string;
  warehouseId?: string;
  requireLots?: boolean;
  includeInactive?: "true";
  matchVariantSku?: boolean;
  selectedVariantId?: string;
  variants?: CatalogOption[];
  variantQuery?: VariantQueryState;
  disabled?: boolean;
  errorId?: string;
  onSelect: (id: string, option: CatalogOption) => void;
};

export function CatalogPicker({
  id,
  label,
  selected,
  placeholder,
  warehouseId,
  requireLots,
  includeInactive,
  matchVariantSku,
  selectedVariantId,
  variants,
  variantQuery,
  disabled,
  errorId,
  onSelect,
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
          aria-describedby={[`${id}-selection`, errorId]
            .filter(Boolean)
            .join(" ")}
          className="h-auto min-h-9 min-w-0 justify-between py-2 text-left font-normal whitespace-normal"
        >
          <span id={`${id}-selection`} className="min-w-0 wrap-anywhere">
            {selected ? (
              <>
                {selected.name}{" "}
                <span className="text-xs text-muted-foreground">
                  · {selected.sku}
                  {selected.isActive === false && " · Inactivo"}
                </span>
              </>
            ) : (
              <span className="text-muted-foreground">
                {placeholder ?? `Seleccionar ${label.toLowerCase()}`}
              </span>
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
          warehouseId={warehouseId}
          requireLots={requireLots}
          includeInactive={includeInactive}
          matchVariantSku={matchVariantSku}
          selectedVariantId={selectedVariantId}
          variants={variants}
          variantQuery={variantQuery}
          onSelect={(optionId, option) => {
            setOpen(false);
            if (
              optionId !== selected?.id ||
              (option.matchedVariant &&
                option.matchedVariant.id !== selectedVariantId)
            ) {
              onSelect(optionId, option);
            }
          }}
        />
      </PopoverContent>
    </Popover>
  );
}

function CatalogSearch({
  label,
  selected,
  warehouseId,
  requireLots,
  includeInactive,
  matchVariantSku,
  selectedVariantId,
  variants,
  variantQuery,
  onSelect,
}: Pick<
  PickerProps,
  | "label"
  | "selected"
  | "warehouseId"
  | "requireLots"
  | "includeInactive"
  | "matchVariantSku"
  | "selectedVariantId"
  | "variants"
  | "variantQuery"
  | "onSelect"
>) {
  const [term, setTerm] = useState("");
  const [query, setQuery] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const queryClient = useQueryClient();
  const searchProducts = label === "Producto";
  const scheduleQuery = useDebouncedCallback(setQuery, 200);
  const products = useProductOptions({
    variables: {
      q: query,
      warehouseId,
      hasLots: requireLots ? "true" : undefined,
      includeInactive,
      matchVariantSku: matchVariantSku ? "true" : undefined,
    },
    enabled: searchProducts,
    ...(warehouseId || requireLots ? { staleTime: 0 } : {}),
    ...(matchVariantSku ? { retry: false } : {}),
  });
  const awaitingQuery = searchProducts
    ? term.trim() !== query ||
      products.isPending ||
      Boolean((warehouseId || requireLots || products.isError) && products.isFetching)
    : variantQuery?.isPending || (variantQuery?.isError && variantQuery.isFetching);
  const queryFailed =
    !awaitingQuery &&
    (searchProducts ? products.isError : variantQuery?.isError);
  const retry = searchProducts ? products.refetch : variantQuery?.refetch;
  const optionLabel = searchProducts ? "productos" : "variantes";
  const options = searchProducts ? products.data : variants;

  return (
    <>
      <Command
        label={`Buscar ${label.toLowerCase()}`}
        shouldFilter={!searchProducts}
      >
        <CommandInput
          ref={input}
          aria-label={`Buscar ${label.toLowerCase()}`}
          placeholder="Buscar por nombre o SKU"
          value={term}
          maxLength={searchProducts ? 200 : undefined}
          onValueChange={(value) => {
            setTerm(value);
            if (searchProducts) scheduleQuery(value.trim());
          }}
        />
        {awaitingQuery && (
          <p role="status" className="p-3 text-sm text-muted-foreground">
            Buscando {optionLabel}…
          </p>
        )}
        <CommandList className="max-h-[min(18rem,max(5rem,calc(var(--radix-popover-content-available-height)-3rem)))]">
          {!awaitingQuery && !queryFailed && (
            <>
              <CommandEmpty role="status">
                {warehouseId
                  ? "No se encontraron productos con saldo en el almacén origen."
                  : "No se encontraron coincidencias."}
              </CommandEmpty>
              {options?.map((option) => (
                <CommandItem
                  key={option.id}
                  value={option.id}
                  keywords={[option.name, option.sku]}
                  data-checked={
                    (selected?.id === option.id &&
                      (!option.matchedVariant ||
                        option.matchedVariant.id === selectedVariantId)) ||
                    undefined
                  }
                  onSelect={() => {
                    if (searchProducts) {
                      const product = products.data?.find(
                        ({ id }) => id === option.id
                      );
                      if (product) {
                        const { id, name, sku, isActive, hasLots } = product;
                        queryClient.setQueryData(
                          useProductOptions.getKey({ id }),
                          (previous) =>
                            previous ?? [{ id, name, sku, isActive, hasLots }]
                        );
                      }
                    }
                    onSelect(option.id, option);
                  }}
                >
                  <div className="min-w-0 flex-1 wrap-anywhere">
                    <p>{option.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {option.sku}
                      {option.isActive === false && " · Inactivo"}
                    </p>
                    {option.matchedVariant && (
                      <p className="text-xs text-muted-foreground">
                        Variante {option.matchedVariant.name} ·{" "}
                        {option.matchedVariant.sku}
                        {option.matchedVariant.isActive === false &&
                          " · Inactiva"}
                      </p>
                    )}
                  </div>
                </CommandItem>
              ))}
            </>
          )}
        </CommandList>
      </Command>
      {queryFailed && (
        <p role="alert" className="p-3 text-sm text-destructive">
          No se pudieron buscar {optionLabel}.{" "}
          <button
            type="button"
            onClick={() => {
              input.current?.focus();
              void retry?.({ cancelRefetch: false });
            }}
            className="underline underline-offset-4"
          >
            Reintentar
          </button>
        </p>
      )}
    </>
  );
}
