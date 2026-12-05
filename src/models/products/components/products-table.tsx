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
import type { CategoriesService } from "@/models/categories/mvc/service";
import { DeleteProductsDialog } from "@/models/products/components/delete-products-dialog";
import { ProductsTableActionBar } from "@/models/products/components/products-table-action-bar";
import { getProductsTableColumns } from "@/models/products/components/products-table-columns";
import { ProductsTableToolbarActions } from "@/models/products/components/products-table-toolbar-actions";
import { UpdateProductSheet } from "@/models/products/components/update-product-sheet";
import { ProductsService } from "@/models/products/mvc/service";
import { TagsService } from "@/models/tags/mvc/service";
import type { UnitsOfMeasureService } from "@/models/units-of-measure/mvc/service";
import { DataTableRowAction, QueryKeys } from "@/types/data-table";

type Products = Awaited<ReturnType<typeof ProductsService.getAll>>;
type Tags = Awaited<ReturnType<typeof TagsService.get>>;
type Categories = Awaited<ReturnType<typeof CategoriesService.get>>;
type UnitsOfMeasure = Awaited<ReturnType<typeof UnitsOfMeasureService.get>>;
type Product = Products["data"][number];

type Props = {
  promises: Promise<[Products, Tags, Categories, UnitsOfMeasure]>;
  canCreate: boolean;
  canUpdate: boolean;
  canDelete: boolean;
  queryKeys?: Partial<QueryKeys>;
};

export function ProductsTable({ promises, canCreate, canUpdate, canDelete, queryKeys }: Props) {
  const { enableAdvancedFilter, filterFlag } = useFeatureFlags();

  const [{ data, pageCount }, tags, categories, unitsOfMeasure] = use(promises);

  const [rowAction, setRowAction] =
    useState<DataTableRowAction<Product> | null>(null);

  const columns = useMemo(
    () =>
      getProductsTableColumns({
        tags: tags ?? [],
        categories: categories ?? [],
        unitsOfMeasure: unitsOfMeasure ?? [],
        canUpdate,
        canDelete,
        setRowAction,
      }),
    [tags, categories, unitsOfMeasure, canUpdate, canDelete]
  );

  const { table, shallow, debounceMs, throttleMs } = useDataTable({
    data,
    columns,
    pageCount,
    enableAdvancedFilter,
    initialState: {
      sorting: [{ id: "createdAt", desc: true }],
      columnPinning: { right: ["actions"] },
    },
    queryKeys,
    getRowId: (originalRow) => originalRow.id,
    shallow: false,
    clearOnDefault: false,
  });

  return (
    <>
      <DataTable
        label="Productos"
        table={table}
        actionBar={<ProductsTableActionBar table={table} canDelete={canDelete} />}
      >
        {enableAdvancedFilter ? (
          <DataTableAdvancedToolbar table={table}>
            <ProductsTableToolbarActions table={table} canCreate={canCreate} canDelete={canDelete} />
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
            <ProductsTableToolbarActions table={table} canCreate={canCreate} canDelete={canDelete} />
            <DataTableSortList table={table} align="end" />
          </DataTableToolbar>
        )}
      </DataTable>
      {canUpdate && <UpdateProductSheet
        key={rowAction?.row.original.id}
        open={rowAction?.variant === "update"}
        onOpenChange={() => setRowAction(null)}
        product={rowAction?.row.original ?? null}
      />}
      {canDelete && <DeleteProductsDialog
        open={rowAction?.variant === "delete"}
        onOpenChange={() => setRowAction(null)}
        products={rowAction?.row.original ? [rowAction?.row.original] : []}
        showTrigger={false}
        onSuccess={() => rowAction?.row.toggleSelected(false)}
      />}
    </>
  );
}
