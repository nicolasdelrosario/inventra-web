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
import { DeleteTagsDialog } from "@/models/tags/components/delete-tags-dialog";
import { TagsTableActionBar } from "@/models/tags/components/tags-table-action-bar";
import { getTagsTableColumns } from "@/models/tags/components/tags-table-columns";
import { TagsTableToolbarActions } from "@/models/tags/components/tags-table-toolbar-actions";
import { UpdateTagSheet } from "@/models/tags/components/update-tag-sheet";
import { TagsService } from "@/models/tags/mvc/service";
import { DataTableRowAction, QueryKeys } from "@/types/data-table";

type Tags = Awaited<ReturnType<typeof TagsService.getAll>>;
type Tag = Tags["data"][number];

type Props = {
  promises: Promise<[Tags]>;
  queryKeys?: Partial<QueryKeys>;
};

export function TagsTable({ promises, queryKeys }: Props) {
  const { enableAdvancedFilter, filterFlag } = useFeatureFlags();

  const [{ data, pageCount }] = use(promises);

  const [rowAction, setRowAction] = useState<DataTableRowAction<Tag> | null>(
    null
  );
  const tagToEdit = rowAction?.variant === "update" ? rowAction.row.original : null;

  const columns = useMemo(
    () =>
      getTagsTableColumns({
        setRowAction,
      }),
    []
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
      <DataTable label="Etiquetas" table={table} actionBar={<TagsTableActionBar table={table} />}>
        {enableAdvancedFilter ? (
          <DataTableAdvancedToolbar table={table}>
            <TagsTableToolbarActions table={table} />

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
            <TagsTableToolbarActions table={table} />
            <DataTableSortList table={table} align="end" />
          </DataTableToolbar>
        )}
      </DataTable>

      <IfAllowed permission={Permission.MANAGE_TAGS}>
        <UpdateTagSheet
          key={tagToEdit?.id}
          open={Boolean(tagToEdit)}
          onOpenChange={() => setRowAction(null)}
          tag={tagToEdit}
        />
        <DeleteTagsDialog
          open={rowAction?.variant === "delete"}
          onOpenChange={() => setRowAction(null)}
          tags={rowAction?.row.original ? [rowAction.row.original] : []}
          showTrigger={false}
          onSuccess={() => rowAction?.row.toggleSelected(false)}
        />
      </IfAllowed>
    </>
  );
}
