"use client";

import { use, useMemo, useState } from "react";

import { useFeatureFlags } from "@/app/(protected)/dashboard/components/providers/feature-flags-provider";
import IfAllowed from "@/components/common/if-allowed";
import { DataTable } from "@/components/data-table/data-table";
import { DataTableAdvancedToolbar } from "@/components/data-table/data-table-advanced-toolbar";
import { DataTableFilterList } from "@/components/data-table/data-table-filter-list";
import { DataTableFilterMenu } from "@/components/data-table/data-table-filter-menu";
import { DataTableSortList } from "@/components/data-table/data-table-sort-list";
import { DataTableToolbar } from "@/components/data-table/data-table-toolbar";
import { useDataTable } from "@/hooks/use-data-table";
import { Permission } from "@/lib/rbac/permissions";
import { CategoriesTableActionBar } from "@/models/categories/components/categories-table-action-bar";
import { getCategoriesTableColumns } from "@/models/categories/components/categories-table-columns";
import { CategoriesTableToolbarActions } from "@/models/categories/components/categories-table-toolbar-actions";
import { DeleteCategoriesDialog } from "@/models/categories/components/delete-categories-dialog";
import { UpdateCategorySheet } from "@/models/categories/components/update-category-sheet";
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
  const categoryToEdit = rowAction?.variant === "update" ? rowAction.row.original : null;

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
        label="Categorías"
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
      <IfAllowed permission={Permission.UPDATE_CATEGORY}>
        <UpdateCategorySheet
          key={categoryToEdit?.id}
          open={Boolean(categoryToEdit)}
          onOpenChange={(open) => {
            if (!open) setRowAction(null);
          }}
          category={categoryToEdit}
        />
      </IfAllowed>
      <IfAllowed permission={Permission.DELETE_CATEGORY}>
        <DeleteCategoriesDialog
          open={rowAction?.variant === "delete"}
          onOpenChange={() => setRowAction(null)}
          categories={rowAction?.row.original ? [rowAction?.row.original] : []}
          showTrigger={false}
          onSuccess={() => rowAction?.row.toggleSelected(false)}
        />
      </IfAllowed>
    </>
  );
}
