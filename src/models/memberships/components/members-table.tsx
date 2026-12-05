"use client";

import * as React from "react";

import { useFeatureFlags } from "@/app/(protected)/dashboard/components/providers/feature-flags-provider";
import IfAllowed from "@/components/common/if-allowed";
import { DataTable } from "@/components/data-table/data-table";
import { DataTableAdvancedToolbar } from "@/components/data-table/data-table-advanced-toolbar";
import { DataTableFilterList } from "@/components/data-table/data-table-filter-list";
import { DataTableFilterMenu } from "@/components/data-table/data-table-filter-menu";
import { DataTableSortList } from "@/components/data-table/data-table-sort-list";
import { DataTableToolbar } from "@/components/data-table/data-table-toolbar";
import { TableExportActions } from "@/components/data-table/table-export-actions";
import { useDataTable } from "@/hooks/use-data-table";
import { Permission } from "@/lib/rbac/permissions";
import { DeleteMembersDialog } from "@/models/memberships/components/delete-members-dialog";
import { MembersTableActionBar } from "@/models/memberships/components/members-table-action-bar";
import { getMembersTableColumns } from "@/models/memberships/components/members-table-columns";
import { UpdateMemberSheet } from "@/models/memberships/components/update-member-sheet";
import { MembershipsService } from "@/models/memberships/mvc/service";
import type { DataTableRowAction, QueryKeys } from "@/types/data-table";

type Members = Awaited<ReturnType<typeof MembershipsService.getAll>>;
type Member = Members["data"][number];

type Props = {
  promises: Promise<[Members]>;
  queryKeys?: Partial<QueryKeys>;
};

export function MembersTable({ promises, queryKeys }: Props) {
  const { enableAdvancedFilter, filterFlag } = useFeatureFlags();

  const [{ data, pageCount }] = React.use(promises);

  const [rowAction, setRowAction] =
    React.useState<DataTableRowAction<Member> | null>(null);

  const columns = React.useMemo(
    () => getMembersTableColumns({ setRowAction }),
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
        label="Miembros"
        table={table}
        actionBar={<MembersTableActionBar table={table} />}
      >
        {enableAdvancedFilter ? (
          <DataTableAdvancedToolbar table={table}>
            <TableExportActions table={table} resource="members" filename="memberships" />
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
            <TableExportActions table={table} resource="members" filename="memberships" />
            <DataTableSortList table={table} align="end" />
          </DataTableToolbar>
        )}
      </DataTable>

      <UpdateMemberSheet
        open={rowAction?.variant === "update"}
        onOpenChange={() => setRowAction(null)}
        member={rowAction?.row.original ?? null}
      />

      <IfAllowed permission={Permission.DELETE_USER}>
        <DeleteMembersDialog
          open={rowAction?.variant === "delete"}
          onOpenChange={() => setRowAction(null)}
          members={rowAction?.row.original ? [rowAction.row.original] : []}
          showTrigger={false}
          onSuccess={() => rowAction?.row.toggleSelected(false)}
        />
      </IfAllowed>
    </>
  );
}
