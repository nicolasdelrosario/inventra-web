"use client";

import type { Table } from "@tanstack/react-table";

import { TableExportActions } from "@/components/data-table/table-export-actions";
import { CreateMemberSheet } from "@/models/memberships/components/create-member-sheet";
import { DeleteMembersDialog } from "@/models/memberships/components/delete-members-dialog";
import { MembershipsService } from "@/models/memberships/mvc/service";

type Members = Awaited<ReturnType<typeof MembershipsService.getAll>>;
type Member = Members["data"][number];

type Props = {
  table: Table<Member>;
};

export function MembersTableToolbarActions({ table }: Props) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      {table.getFilteredSelectedRowModel().rows.length > 0 && (
        <DeleteMembersDialog
          members={table
            .getFilteredSelectedRowModel()
            .rows.map((row) => row.original)}
          onSuccess={() => table.toggleAllRowsSelected(false)}
        />
      )}
      <CreateMemberSheet />
      <TableExportActions table={table} resource="members" filename="memberships" />
    </div>
  );
}
