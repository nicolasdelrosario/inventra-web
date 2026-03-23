"use client";

import * as React from "react";

import { useFeatureFlags } from "@/app/(protected)/dashboard/components/providers/feature-flags-provider";
import { DataTable } from "@/components/data-table/data-table";
import { DataTableAdvancedToolbar } from "@/components/data-table/data-table-advanced-toolbar";
import { DataTableFilterList } from "@/components/data-table/data-table-filter-list";
import { DataTableFilterMenu } from "@/components/data-table/data-table-filter-menu";
import { DataTableSortList } from "@/components/data-table/data-table-sort-list";
import { DataTableToolbar } from "@/components/data-table/data-table-toolbar";
import { useDataTable } from "@/hooks/use-data-table";
import { CompanyService } from "@/models/companies/mvc/service";
import type { DataTableRowAction, QueryKeys } from "@/types/data-table";

import { DeactivateUsersDialog } from "./deactivate-users-dialog";
import { UpdateUserSheet } from "./update-user-sheet";
import { UsersTableActionBar } from "./users-table-action-bar";
import { getUsersTableColumns } from "./users-table-columns";
import { UsersTableToolbarActions } from "./users-table-toolbar-actions";

type GetMembersResult = Awaited<ReturnType<typeof CompanyService.getMembers>>;
type Member = GetMembersResult["data"][number];

type UsersTableProps = {
  promises: Promise<[GetMembersResult]>;
  queryKeys?: Partial<QueryKeys>;
};

export function UsersTable({ promises, queryKeys }: UsersTableProps) {
  const { enableAdvancedFilter, filterFlag } = useFeatureFlags();

  const [{ data, pageCount }] = React.use(promises);

  const [rowAction, setRowAction] =
    React.useState<DataTableRowAction<Member> | null>(null);

  const columns = React.useMemo(
    () => getUsersTableColumns({ setRowAction }),
    []
  );

  const { table, shallow, debounceMs, throttleMs } = useDataTable<Member>({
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
    clearOnDefault: true,
  });

  return (
    <>
      <DataTable
        table={table}
        actionBar={<UsersTableActionBar table={table} />}
      >
        {enableAdvancedFilter ? (
          <DataTableAdvancedToolbar table={table}>
            <UsersTableToolbarActions table={table} />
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
            <UsersTableToolbarActions table={table} />
            <DataTableSortList table={table} align="end" />
          </DataTableToolbar>
        )}
      </DataTable>

      <UpdateUserSheet
        open={rowAction?.variant === "update"}
        onOpenChange={() => setRowAction(null)}
        user={rowAction?.row.original ?? null}
      />

      <DeactivateUsersDialog
        open={rowAction?.variant === "delete"}
        onOpenChange={() => setRowAction(null)}
        users={rowAction?.row.original ? [rowAction.row.original] : []}
        showTrigger={false}
        onSuccess={() => rowAction?.row.toggleSelected(false)}
      />
    </>
  );
}
