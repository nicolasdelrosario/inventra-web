import { ChevronsUpDown } from "lucide-react";
import { useState } from "react";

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
import type { PurchaseOrdersService } from "@/models/purchase-orders/mvc/service";
import { usePurchaseOrderVariantOptions } from "@/models/purchase-orders/queries";
import { PURCHASE_VARIANT_SEARCH_MAX_LENGTH } from "@/models/purchase-orders/schemas";

type Variant = Awaited<ReturnType<typeof PurchaseOrdersService.getVariantOptions>>[number];

type Props = {
  id: string;
  value: string;
  selectedLabel?: string;
  disabled: boolean;
  errorId?: string;
  onSelect: (variant: Variant) => void;
};

export function PurchaseOrderVariantPicker({
  id,
  value,
  selectedLabel,
  disabled,
  errorId,
  onSelect,
}: Props) {
  const [open, setOpen] = useState(false);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          id={id}
          type="button"
          variant="outline"
          disabled={disabled}
          aria-describedby={[`${id}-selection`, errorId].filter(Boolean).join(" ")}
          aria-invalid={Boolean(errorId) || undefined}
          className="h-auto min-h-9 min-w-0 justify-between py-2 text-left font-normal whitespace-normal"
        >
          <span id={`${id}-selection`} className="min-w-0 wrap-anywhere">
            {selectedLabel ?? "Seleccionar variante"}
          </span>
          <ChevronsUpDown className="text-muted-foreground" />
        </Button>
      </PopoverTrigger>
      <PopoverContent
        align="start"
        aria-label="Buscar variante"
        className="w-(--radix-popover-trigger-width) max-w-[calc(100vw-2rem)] min-w-56 p-0"
      >
        <PurchaseOrderVariantSearch
          value={value}
          onSelect={(variant) => {
            if (value !== variant.id) onSelect(variant);
            setOpen(false);
          }}
        />
      </PopoverContent>
    </Popover>
  );
}

function PurchaseOrderVariantSearch({ value, onSelect }: Pick<Props, "value" | "onSelect">) {
  const [term, setTerm] = useState("");
  const [query, setQuery] = useState("");
  const scheduleQuery = useDebouncedCallback(setQuery, 200);
  const options = usePurchaseOrderVariantOptions({ variables: { q: query }, staleTime: 0 });
  const loading = term.trim() !== query || options.isPending || options.isFetching;

  return (
    <Command label="Buscar variante" shouldFilter={false}>
      <CommandInput
        aria-label="Buscar variante"
        placeholder="Producto, variante o SKU"
        maxLength={PURCHASE_VARIANT_SEARCH_MAX_LENGTH}
        value={term}
        onValueChange={(text) => {
          setTerm(text);
          scheduleQuery(text.trim());
        }}
      />
      {loading && <p role="status" className="p-3 text-sm text-muted-foreground">Buscando variantes…</p>}
      {!loading && options.isError && (
        <p role="alert" className="p-3 text-sm text-destructive">
          No se pudieron buscar variantes.{" "}
          <button type="button" onClick={() => void options.refetch()} className="underline underline-offset-4">
            Reintentar
          </button>
        </p>
      )}
      <CommandList className="max-h-[min(18rem,max(5rem,calc(var(--radix-popover-content-available-height)-3rem)))]">
        {!loading && !options.isError && (
          <>
            <CommandEmpty role="status">
              {query ? "No se encontraron variantes." : "No hay variantes activas para añadir partidas."}
            </CommandEmpty>
            {options.data?.map((variant) => (
              <CommandItem
                key={variant.id}
                value={variant.id}
                data-checked={value === variant.id || undefined}
                onSelect={() => onSelect(variant)}
              >
                <div className="min-w-0 flex-1 wrap-anywhere">
                  <p>{variant.productName} · {variant.name}</p>
                  <p className="text-xs text-muted-foreground">{variant.sku}</p>
                </div>
              </CommandItem>
            ))}
          </>
        )}
      </CommandList>
    </Command>
  );
}
