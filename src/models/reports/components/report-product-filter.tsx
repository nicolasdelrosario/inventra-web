"use client";

import { X } from "lucide-react";
import { useId, useState } from "react";

import { Button } from "@/components/ui/button";
import { FieldLabel } from "@/components/ui/field";
import { type CatalogOption, CatalogPicker } from "@/models/products/components/catalog-picker";

export function ReportProductFilter({ selected, errorId }: { selected?: CatalogOption; errorId?: string }) {
  const id = useId();
  const [product, setProduct] = useState(selected);

  return (
    <div className="grid min-w-0 gap-1.5">
      <FieldLabel htmlFor={id}>Producto</FieldLabel>
      <input name="productId" type="hidden" value={product?.id ?? ""} />
      <div className="flex min-w-0 items-center gap-1">
        <div className="grid min-w-0 flex-1">
          <CatalogPicker
            id={id}
            label="Producto"
            placeholder="Todos los productos"
            selected={product}
            includeInactive="true"
            errorId={errorId}
            onSelect={(_, option) => setProduct(option)}
          />
        </div>
        {product && (
          <Button
            type="button"
            size="icon-lg"
            variant="ghost"
            aria-label="Quitar filtro de producto"
            onClick={() => {
              document.getElementById(id)?.focus();
              setProduct(undefined);
            }}
          >
            <X />
          </Button>
        )}
      </div>
    </div>
  );
}
