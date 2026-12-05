"use client";

import type { Table } from "@tanstack/react-table";

import IfAllowed from "@/components/common/if-allowed";
import { TableExportActions } from "@/components/data-table/table-export-actions";
import { Permission } from "@/lib/rbac/permissions";
import { CreateProductVariantSheet } from "@/models/product-variants/components/create-product-variant-sheet";
import { GenerateProductVariantsDialog } from "@/models/product-variants/components/generate-product-variants-dialog";
import { ProductVariantsService } from "@/models/product-variants/mvc/service";

type ProductVariants = Awaited<
  ReturnType<typeof ProductVariantsService.getByProduct>
>;
type ProductVariant = ProductVariants["data"][number];

type Props = {
  table: Table<ProductVariant>;
  productId: string;
};

export function ProductVariantsTableToolbarActions({
  table,
  productId,
}: Props) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <IfAllowed permission={Permission.CREATE_VARIANT}>
        <GenerateProductVariantsDialog key={productId} productId={productId} />
        <CreateProductVariantSheet productId={productId} />
      </IfAllowed>
      <TableExportActions table={table} resource="variants" filename="variantes-del-producto" scopeId={productId} />
    </div>
  );
}
