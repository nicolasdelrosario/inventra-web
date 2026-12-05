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
import { DeleteProductOptionsDialog } from "@/models/product-options/components/delete-product-options-dialog";
import { ProductOptionsTableActionBar } from "@/models/product-options/components/product-options-table-action-bar";
import { getProductOptionsTableColumns } from "@/models/product-options/components/product-options-table-columns";
import { ProductOptionsTableToolbarActions } from "@/models/product-options/components/product-options-table-toolbar-actions";
import { UpdateProductOptionSheet } from "@/models/product-options/components/update-product-option-sheet";
import { ProductOptionsService } from "@/models/product-options/mvc/service";
import { DataTableRowAction, QueryKeys } from "@/types/data-table";

type ProductOptions = Awaited<
  ReturnType<typeof ProductOptionsService.getByProduct>
>;
type ProductOption = ProductOptions["data"][number];

type Props = {
  promises: Promise<[ProductOptions]>;
  productId: string;
  queryKeys?: Partial<QueryKeys>;
};

export function ProductOptionsTable({ promises, productId, queryKeys }: Props) {
  const { enableAdvancedFilter, filterFlag } = useFeatureFlags();
  const { can } = useRBACContext();
  const canUpdate = can(Permission.UPDATE_VARIANT);
  const canDelete = can(Permission.DELETE_VARIANT);

  const [{ data, pageCount }] = use(promises);

  const [rowAction, setRowAction] =
    useState<DataTableRowAction<ProductOption> | null>(null);

  const columns = useMemo(
    () => getProductOptionsTableColumns({ canUpdate, canDelete, setRowAction }),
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
        label="Opciones del producto"
        table={table}
        actionBar={<ProductOptionsTableActionBar table={table} />}
      >
        {enableAdvancedFilter ? (
          <DataTableAdvancedToolbar table={table}>
            <ProductOptionsTableToolbarActions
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
            <ProductOptionsTableToolbarActions
              table={table}
              productId={productId}
            />
            <DataTableSortList table={table} align="end" />
          </DataTableToolbar>
        )}
      </DataTable>

      {canUpdate && (
        <UpdateProductOptionSheet
          open={rowAction?.variant === "update"}
          onOpenChange={() => setRowAction(null)}
          productOption={rowAction?.row.original ?? null}
        />
      )}

      {canDelete && (
        <DeleteProductOptionsDialog
          open={rowAction?.variant === "delete"}
          onOpenChange={() => setRowAction(null)}
          productOptions={rowAction?.row.original ? [rowAction.row.original] : []}
          showTrigger={false}
          onSuccess={() => rowAction?.row.toggleSelected(false)}
        />
      )}
    </>
  );
}
