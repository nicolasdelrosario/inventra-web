"use client";

import type { Table } from "@tanstack/react-table";

import IfAllowed from "@/components/common/if-allowed";
import { TableExportActions } from "@/components/data-table/table-export-actions";
import { Permission } from "@/lib/rbac/permissions";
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
    <div className="flex flex-wrap items-center gap-2">
      {selected.length > 0 && (
        <IfAllowed permission={Permission.DELETE_VARIANT}>
          <DeleteProductVariantsDialog
            productVariants={selected.map((row) => row.original)}
            onSuccess={() => table.toggleAllRowsSelected(false)}
          />
        </IfAllowed>
      )}
      <IfAllowed permission={Permission.CREATE_VARIANT}>
        <GenerateProductVariantsDialog
          productId={productId}
          product={product}
          options={options}
        />
        <CreateProductVariantSheet productId={productId} />
      </IfAllowed>
      <TableExportActions table={table} resource="variants" filename="variantes-del-producto" scopeId={productId} />
    </div>
  );
}
