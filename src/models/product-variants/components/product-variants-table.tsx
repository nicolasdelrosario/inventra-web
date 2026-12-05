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
import { ProductOptionsService } from "@/models/product-options/mvc/service";
import { DeleteProductVariantsDialog } from "@/models/product-variants/components/delete-product-variants-dialog";
import { ProductVariantsTableActionBar } from "@/models/product-variants/components/product-variants-table-action-bar";
import { getProductVariantsTableColumns } from "@/models/product-variants/components/product-variants-table-columns";
import { ProductVariantsTableToolbarActions } from "@/models/product-variants/components/product-variants-table-toolbar-actions";
import { UpdateProductVariantSheet } from "@/models/product-variants/components/update-product-variant-sheet";
import { ProductVariantsService } from "@/models/product-variants/mvc/service";
import { ProductsService } from "@/models/products/mvc/service";
import type { DataTableRowAction, QueryKeys } from "@/types/data-table";

type ProductVariants = Awaited<
  ReturnType<typeof ProductVariantsService.getByProduct>
>;
type ProductVariant = ProductVariants["data"][number];

type ProductOptions = Awaited<
  ReturnType<typeof ProductOptionsService.getAllByProduct>
>;

type Product = Awaited<ReturnType<typeof ProductsService.getById>>;

type Props = {
  promises: Promise<[ProductVariants, ProductOptions, Product]>;
  productId: string;
  queryKeys?: Partial<QueryKeys>;
};

export function ProductVariantsTable({
  promises,
  productId,
  queryKeys,
}: Props) {
  const { enableAdvancedFilter, filterFlag } = useFeatureFlags();
  const { can } = useRBACContext();
  const canUpdate = can(Permission.UPDATE_VARIANT);
  const canDelete = can(Permission.DELETE_VARIANT);

  const [{ data, pageCount }, options, product] = use(promises);

  const [rowAction, setRowAction] =
    useState<DataTableRowAction<ProductVariant> | null>(null);

  const columns = useMemo(
    () => getProductVariantsTableColumns({ canUpdate, canDelete, setRowAction }),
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
        label="Variantes del producto"
        table={table}
        actionBar={<ProductVariantsTableActionBar table={table} />}
      >
        {enableAdvancedFilter ? (
          <DataTableAdvancedToolbar table={table}>
            <ProductVariantsTableToolbarActions
              table={table}
              productId={productId}
              product={product}
              options={options}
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
            <ProductVariantsTableToolbarActions
              table={table}
              productId={productId}
              product={product}
              options={options}
            />
            <DataTableSortList table={table} align="end" />
          </DataTableToolbar>
        )}
      </DataTable>
      {canUpdate && (
        <UpdateProductVariantSheet
          open={rowAction?.variant === "update"}
          onOpenChange={() => setRowAction(null)}
          productVariant={rowAction?.row.original ?? null}
          productId={productId}
        />
      )}

      {canDelete && (
        <DeleteProductVariantsDialog
          open={rowAction?.variant === "delete"}
          onOpenChange={() => setRowAction(null)}
          productVariants={
            rowAction?.row.original ? [rowAction.row.original] : []
          }
          showTrigger={false}
          onSuccess={() => rowAction?.row.toggleSelected(false)}
        />
      )}
    </>
  );
}
