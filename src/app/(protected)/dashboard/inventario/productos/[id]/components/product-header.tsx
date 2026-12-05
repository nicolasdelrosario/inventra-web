"use client";

import { ArrowLeft, Check, CircleDashed, Layers, Package } from "lucide-react";
import Link from "next/link";
import * as React from "react";

import { TypographyInlineCode } from "@/components/typography";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { colorOptions } from "@/lib/colors";
import { Permission } from "@/lib/rbac/permissions";
import { useRBACContext } from "@/models/auth/components/rbac-context";
import { UpdateProductSheet } from "@/models/products/components/update-product-sheet";
import type { ProductsService } from "@/models/products/mvc/service";

type Product = Awaited<ReturnType<typeof ProductsService.getById>>;

type Props = {
  product: Product;
};

export function ProductHeader({ product }: Props) {
  const { can } = useRBACContext();
  const canUpdate = can(Permission.UPDATE_PRODUCT);
  const [editingProduct, setEditingProduct] = React.useState<Product | null>(null);

  return (
    <>
      <header className="flex flex-wrap items-start justify-between gap-4 border-b pb-7">
        <div className="flex min-w-0 flex-1 flex-col gap-3">
          <div className="flex min-w-0 items-start gap-2">
            <Button variant="ghost" size="icon" asChild className="-ml-2">
              <Link href="/dashboard/inventario/productos" aria-label="Volver a productos">
                <ArrowLeft className="size-4" />
              </Link>
            </Button>
            <h1 className="min-w-0 break-words text-3xl font-semibold tracking-tight sm:text-4xl">{product.name}</h1>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <TypographyInlineCode>{product.sku}</TypographyInlineCode>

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

        {canUpdate && (
          <Button variant="outline" size="sm" onClick={() => setEditingProduct(product)}>
            Editar
          </Button>
        )}
      </header>

      {canUpdate && (
        <UpdateProductSheet
          open={Boolean(editingProduct)}
          onOpenChange={(open) => { if (!open) setEditingProduct(null); }}
          product={editingProduct}
        />
      )}
    </>
  );
}
