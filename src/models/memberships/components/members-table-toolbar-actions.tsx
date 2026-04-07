"use client";

import type { Table } from "@tanstack/react-table";
import { Download } from "lucide-react";

import { Button } from "@/components/ui/button";
import { exportTableToCSV } from "@/lib/export";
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
    <div className="flex items-center gap-2">
      {table.getFilteredSelectedRowModel().rows.length > 0 && (
        <DeleteMembersDialog
          members={table
            .getFilteredSelectedRowModel()
            .rows.map((row) => row.original)}
          onSuccess={() => table.toggleAllRowsSelected(false)}
        />
      )}
      <CreateMemberSheet />
      <Button
        variant="outline"
        size="sm"
        onClick={() =>
          exportTableToCSV(table, {
            filename: "usuarios",
            excludeColumns: ["select", "actions"],
          })
        }
      >
        <Download />
        Exportar
      </Button>
    </div>
  );
}
