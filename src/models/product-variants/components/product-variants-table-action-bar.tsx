"use client";

import type { Table } from "@tanstack/react-table";

import IfAllowed from "@/components/common/if-allowed";
import { DataTableSelectionActions } from "@/components/data-table/data-table-selection-actions";
import { Permission } from "@/lib/rbac/permissions";
import { DeleteProductVariantsDialog } from "@/models/product-variants/components/delete-product-variants-dialog";
import { ProductVariantsService } from "@/models/product-variants/mvc/service";

type ProductVariants = Awaited<
  ReturnType<typeof ProductVariantsService.getByProduct>
>;
type ProductVariant = ProductVariants["data"][number];

type Props = { table: Table<ProductVariant> };

export function ProductVariantsTableActionBar({ table }: Props) {
  const rows = table.getFilteredSelectedRowModel().rows;
  const selectedProductOptions = rows.map((r) => r.original);

  return (
    <DataTableSelectionActions table={table} filename="variantes-del-producto">
      <IfAllowed permission={Permission.DELETE_VARIANT}>
        <DeleteProductVariantsDialog
          productVariants={selectedProductOptions}
          onSuccess={() => table.toggleAllRowsSelected(false)}
        />
      </IfAllowed>
    </DataTableSelectionActions>
  );
}
