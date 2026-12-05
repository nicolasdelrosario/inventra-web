"use client";

import type { Table } from "@tanstack/react-table";

import { DataTableSelectionActions } from "@/components/data-table/data-table-selection-actions";
import { DeleteMembersDialog } from "@/models/memberships/components/delete-members-dialog";
import { MembershipsService } from "@/models/memberships/mvc/service";

type Members = Awaited<ReturnType<typeof MembershipsService.getAll>>;
type Member = Members["data"][number];

type Props = {
  table: Table<Member>;
};

export function MembersTableActionBar({ table }: Props) {
  const rows = table.getFilteredSelectedRowModel().rows;

  const selectedMembers = rows.map((r) => r.original);

  return (
    <DataTableSelectionActions table={table}>
      <DeleteMembersDialog
        members={selectedMembers}
        onSuccess={() => table.toggleAllRowsSelected(false)}
      />
    </DataTableSelectionActions>
  );
}
