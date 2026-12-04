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
import type { PurchaseOrderFormOptions } from "@/models/purchase-orders/forms";

type Variant = PurchaseOrderFormOptions["variants"][number];

type Props = {
  id: string;
  value: string;
  selectedLabel?: string;
  variants: Variant[];
  disabled: boolean;
  errorId?: string;
  onSelect: (variant: Variant) => void;
};

export function PurchaseOrderVariantPicker({
  id,
  value,
  selectedLabel,
  variants,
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
          aria-describedby={errorId}
          aria-invalid={Boolean(errorId) || undefined}
          className="h-auto min-h-9 min-w-0 justify-between py-2 text-left font-normal whitespace-normal"
        >
          <span className="min-w-0 wrap-anywhere">
            {selectedLabel ?? "Seleccionar variante"}
          </span>
          <ChevronsUpDown className="text-muted-foreground" />
        </Button>
      </PopoverTrigger>
      <PopoverContent
        align="start"
        className="w-(--radix-popover-trigger-width) max-w-[calc(100vw-2rem)] min-w-56 p-0"
      >
        <Command>
          <CommandInput
            aria-label="Buscar variante"
            placeholder="Producto, variante o SKU"
          />
          <CommandList>
            <CommandEmpty>No se encontraron variantes.</CommandEmpty>
            {variants.map((variant) => (
              <CommandItem
                key={variant.id}
                value={variant.id}
                keywords={[variant.productName, variant.name, variant.sku]}
                data-checked={value === variant.id || undefined}
                onSelect={() => {
                  if (value !== variant.id) onSelect(variant);
                  setOpen(false);
                }}
              >
                <div className="min-w-0 flex-1 wrap-anywhere">
                  <p>
                    {variant.productName} · {variant.name}
                  </p>
                  <p className="text-xs text-muted-foreground">{variant.sku}</p>
                </div>
              </CommandItem>
            ))}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
