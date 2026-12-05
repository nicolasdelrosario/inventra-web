"use client";

import type { Table } from "@tanstack/react-table";

import IfAllowed from "@/components/common/if-allowed";
import { TableExportActions } from "@/components/data-table/table-export-actions";
import { Permission } from "@/lib/rbac/permissions";
import { CreateProductOptionSheet } from "@/models/product-options/components/create-product-option-sheet";
import { ProductOptionsService } from "@/models/product-options/mvc/service";

type ProductOptions = Awaited<
  ReturnType<typeof ProductOptionsService.getByProduct>
>;
type ProductOption = ProductOptions["data"][number];

type Props = {
  table: Table<ProductOption>;
  productId: string;
};

export function ProductOptionsTableToolbarActions({ table, productId }: Props) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <IfAllowed permission={Permission.CREATE_VARIANT}>
        <CreateProductOptionSheet productId={productId} />
      </IfAllowed>

      <TableExportActions table={table} resource="options" filename="opciones-del-producto" scopeId={productId} />
    </div>
  );
}
