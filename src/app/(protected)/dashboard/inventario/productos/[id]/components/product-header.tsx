"use client";

import { ArrowLeft, Check, CircleDashed, Layers, Package } from "lucide-react";
import Link from "next/link";
import * as React from "react";

import { TypographyH1, TypographyInlineCode } from "@/components/typography";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { colorOptions } from "@/lib/colors";
import { UpdateProductSheet } from "@/models/products/components/update-product-sheet";
import type { ProductsService } from "@/models/products/mvc/service";

type Product = Awaited<ReturnType<typeof ProductsService.getById>>;

type Props = {
  product: Product;
};

export function ProductHeader({ product }: Props) {
  const [sheetOpen, setSheetOpen] = React.useState(false);

  return (
    <>
      <div className="flex items-start justify-between gap-4">
        <div className="flex flex-col gap-2">
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="icon" asChild className="-ml-2">
              <Link href="/dashboard/inventario/productos">
                <ArrowLeft className="size-4" />
              </Link>
            </Button>
            <TypographyH1>{product.name}</TypographyH1>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <TypographyInlineCode>
              {product.sku}
            </TypographyInlineCode>

            <Badge variant={product.isActive ? "default" : "secondary"}>
              {product.isActive ? (
                <Check className="mr-1 size-3" />
              ) : (
                <CircleDashed className="mr-1 size-3" />
              )}
              {product.isActive ? "Activo" : "Inactivo"}
            </Badge>

            {product.hasVariants && (
              <Badge variant="outline">
                <Layers className="mr-1 size-3" />
                Variantes
              </Badge>
            )}

            {product.hasLots && (
              <Badge variant="outline">
                <Package className="mr-1 size-3" />
                Lotes
              </Badge>
            )}

            {product.tags.map((tag) => {
              const option = colorOptions.find((o) => o.value === tag.color);
              return (
                <Badge key={tag.id} variant="outline">
                  <span
                    className={`mr-1 size-2 rounded-full ${option?.class ?? "bg-tag-gray"}`}
                  />
                  {tag.name}
                </Badge>
              );
            })}
          </div>
        </div>

        <Button variant="outline" size="sm" onClick={() => setSheetOpen(true)}>
          Editar
        </Button>
      </div>

      <UpdateProductSheet
        open={sheetOpen}
        onOpenChange={setSheetOpen}
        product={product}
      />
    </>
  );
}
