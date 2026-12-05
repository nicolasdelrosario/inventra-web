"use client";

import { use, useMemo, useState } from "react";

import { useFeatureFlags } from "@/app/(protected)/dashboard/components/providers/feature-flags-provider";
import { DataTable } from "@/components/data-table/data-table";
import { DataTableAdvancedToolbar } from "@/components/data-table/data-table-advanced-toolbar";
import { DataTableFilterList } from "@/components/data-table/data-table-filter-list";
import { DataTableFilterMenu } from "@/components/data-table/data-table-filter-menu";
import { DataTableSortList } from "@/components/data-table/data-table-sort-list";
import { DataTableToolbar } from "@/components/data-table/data-table-toolbar";
import { useDataTable } from "@/hooks/use-data-table";
import { Permission } from "@/lib/rbac/permissions";
import { useRBACContext } from "@/models/auth/components/rbac-context";
import { DeleteProductSuppliersDialog } from "@/models/product-suppliers/components/delete-product-suppliers-dialog";
import { ProductSuppliersTableActionBar } from "@/models/product-suppliers/components/product-suppliers-table-actiton-bar";
import { getProductSuppliersTableColumns } from "@/models/product-suppliers/components/product-suppliers-table-columns";
import { ProductSuppliersTableToolbarActions } from "@/models/product-suppliers/components/product-suppliers-table-toolbar-actions";
import { UpdateProductSupplierSheet } from "@/models/product-suppliers/components/update-product-supplier-sheet";
import { ProductSuppliersService } from "@/models/product-suppliers/mvc/service";
import { DataTableRowAction, QueryKeys } from "@/types/data-table";

type ProductSuppliers = Awaited<
  ReturnType<typeof ProductSuppliersService.getByProduct>
>;
type ProductSupplier = ProductSuppliers["data"][number];

type Props = {
  promises: Promise<[ProductSuppliers]>;
  productId: string;
  queryKeys?: Partial<QueryKeys>;
};

export function ProductSuppliersTable({
  promises,
  productId,
  queryKeys,
}: Props) {
  const { enableAdvancedFilter, filterFlag } = useFeatureFlags();
  const { can } = useRBACContext();
  const canUpdate = can(Permission.UPDATE_PRODUCT);
  const canDelete = canUpdate;

  const [{ data, pageCount }] = use(promises);

  const [rowAction, setRowAction] =
    useState<DataTableRowAction<ProductSupplier> | null>(null);
  const associationToEdit = rowAction?.variant === "update" ? rowAction.row.original : null;

  const columns = useMemo(
    () => getProductSuppliersTableColumns({ canUpdate, canDelete, setRowAction }),
    [canUpdate, canDelete]
  );

  const { table, shallow, debounceMs, throttleMs } = useDataTable({
    data,
    columns,
    pageCount,
    enableAdvancedFilter,
    initialState: {
      sorting: [{ id: "createdAt", desc: true }],
      columnPinning: { right: canUpdate || canDelete ? ["actions"] : [] },
    },
    queryKeys,
    getRowId: (originalRow) => originalRow.id,
    shallow: false,
    clearOnDefault: false,
  });

  return (
    <>
      <DataTable
        label="Proveedores del producto"
        table={table}
        actionBar={<ProductSuppliersTableActionBar table={table} />}
      >
        {enableAdvancedFilter ? (
          <DataTableAdvancedToolbar table={table}>
            <ProductSuppliersTableToolbarActions
              table={table}
              productId={productId}
            />

            <DataTableSortList table={table} align="start" />

            {filterFlag === "advancedFilters" ? (
              <DataTableFilterList
                table={table}
                shallow={shallow}
                debounceMs={debounceMs}
                throttleMs={throttleMs}
                align="start"
              />
            ) : (
              <DataTableFilterMenu
                table={table}
                shallow={shallow}
                debounceMs={debounceMs}
                throttleMs={throttleMs}
              />
            )}
          </DataTableAdvancedToolbar>
        ) : (
          <DataTableToolbar table={table}>
            <ProductSuppliersTableToolbarActions
              table={table}
              productId={productId}
            />
            <DataTableSortList table={table} align="end" />
          </DataTableToolbar>
        )}
      </DataTable>

      {canUpdate && (
        <UpdateProductSupplierSheet
          key={associationToEdit?.id}
          open={Boolean(associationToEdit)}
          onOpenChange={(open) => {
            if (!open) setRowAction(null);
          }}
          productSupplier={associationToEdit}
        />
      )}

      {canDelete && (
        <DeleteProductSuppliersDialog
          open={rowAction?.variant === "delete"}
          onOpenChange={() => setRowAction(null)}
          productSuppliers={
            rowAction?.row.original ? [rowAction.row.original] : []
          }
          showTrigger={false}
          onSuccess={() => rowAction?.row.toggleSelected(false)}
        />
      )}
    </>
  );
}
