"use client";

import type { Table } from "@tanstack/react-table";
import { Download } from "lucide-react";

import { Button } from "@/components/ui/button";
import { exportTableToCSV } from "@/lib/export";
import { ProductOptionsService } from "@/models/product-options/mvc/service";
import { CreateProductVariantSheet } from "@/models/product-variants/components/create-product-variant-sheet";
import { DeleteProductVariantsDialog } from "@/models/product-variants/components/delete-product-variants-dialog";
import { GenerateProductVariantsDialog } from "@/models/product-variants/components/generate-product-variants-dialog";
import { ProductVariantsService } from "@/models/product-variants/mvc/service";
import { ProductsService } from "@/models/products/mvc/service";

type ProductVariants = Awaited<
  ReturnType<typeof ProductVariantsService.getByProduct>
>;
type ProductVariant = ProductVariants["data"][number];

type ProductOptions = Awaited<
  ReturnType<typeof ProductOptionsService.getAllByProduct>
>;
type Product = Awaited<ReturnType<typeof ProductsService.getById>>;

type Props = {
  table: Table<ProductVariant>;
  productId: string;
  product: Product;
  options: ProductOptions;
};

export function ProductVariantsTableToolbarActions({
  table,
  productId,
  product,
  options,
}: Props) {
  const selected = table.getFilteredSelectedRowModel().rows;

  return (
    <div className="flex items-center gap-2">
      {selected.length > 0 && (
        <DeleteProductVariantsDialog
          productVariants={selected.map((row) => row.original)}
          onSuccess={() => table.toggleAllRowsSelected(false)}
        />
      )}
      <GenerateProductVariantsDialog
        productId={productId}
        product={product}
        options={options}
      />
      <CreateProductVariantSheet productId={productId} />
      <Button
        variant="outline"
        size="sm"
        onClick={() =>
          exportTableToCSV(table, {
            filename: "variantes-del-producto",
            excludeColumns: ["select", "actions"],
          })
        }
      >
        <Download className="size-4" />
        Exportar
      </Button>
    </div>
  );
}
