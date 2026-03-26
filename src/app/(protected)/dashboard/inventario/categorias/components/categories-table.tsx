"use client";

import { use, useMemo, useState } from "react";

import { useFeatureFlags } from "@/app/(protected)/dashboard/components/providers/feature-flags-provider";
import { CategoriesTableActionBar } from "@/app/(protected)/dashboard/inventario/categorias/components/categories-table-action-bar";
import { getCategoriesTableColumns } from "@/app/(protected)/dashboard/inventario/categorias/components/categories-table-columns";
import { CategoriesTableToolbarActions } from "@/app/(protected)/dashboard/inventario/categorias/components/categories-table-toolbar-actions";
import { DeleteCategoriesDialog } from "@/app/(protected)/dashboard/inventario/categorias/components/delete-categories-dialog";
import { UpdateCategorySheet } from "@/app/(protected)/dashboard/inventario/categorias/components/update-category-sheet";
import { DataTable } from "@/components/data-table/data-table";
import { DataTableAdvancedToolbar } from "@/components/data-table/data-table-advanced-toolbar";
import { DataTableFilterList } from "@/components/data-table/data-table-filter-list";
import { DataTableFilterMenu } from "@/components/data-table/data-table-filter-menu";
import { DataTableSortList } from "@/components/data-table/data-table-sort-list";
import { DataTableToolbar } from "@/components/data-table/data-table-toolbar";
import { useDataTable } from "@/hooks/use-data-table";
import { CategoriesService } from "@/models/categories/mvc/service";
import { TagsService } from "@/models/tags/mvc/service";
import { DataTableRowAction, QueryKeys } from "@/types/data-table";

type Categories = Awaited<ReturnType<typeof CategoriesService.getAll>>;
type Tags = Awaited<ReturnType<typeof TagsService.get>>;
type Category = Categories["data"][number];

type Props = {
  promises: Promise<[Categories, Tags]>;
  queryKeys?: Partial<QueryKeys>;
};

export function CategoriesTable({ promises, queryKeys }: Props) {
  const { enableAdvancedFilter, filterFlag } = useFeatureFlags();

  const [{ data, pageCount }, tags] = use(promises);

  const [rowAction, setRowAction] =
    useState<DataTableRowAction<Category> | null>(null);

  const columns = useMemo(
    () =>
      getCategoriesTableColumns({
        tags,
        setRowAction,
      }),
    [tags]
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
        table={table}
        actionBar={<CategoriesTableActionBar table={table} />}
      >
        {enableAdvancedFilter ? (
          <DataTableAdvancedToolbar table={table}>
            <CategoriesTableToolbarActions table={table} />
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
            <CategoriesTableToolbarActions table={table} />
            <DataTableSortList table={table} align="end" />
          </DataTableToolbar>
        )}
      </DataTable>
      <UpdateCategorySheet
        open={rowAction?.variant === "update"}
        onOpenChange={() => setRowAction(null)}
        category={rowAction?.row.original ?? null}
      />
      <DeleteCategoriesDialog
        open={rowAction?.variant === "delete"}
        onOpenChange={() => setRowAction(null)}
        categories={rowAction?.row.original ? [rowAction?.row.original] : []}
        showTrigger={false}
        onSuccess={() => rowAction?.row.toggleSelected(false)}
      />
    </>
  );
}
