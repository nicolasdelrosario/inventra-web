"use client";

import type { Table } from "@tanstack/react-table";
import { Download } from "lucide-react";

import { Button } from "@/components/ui/button";
import { exportTableToCSV } from "@/lib/export";
import { CompanyService } from "@/models/companies/mvc/service";

import { CreateUserSheet } from "./create-user-sheet";
import { DeactivateUsersDialog } from "./deactivate-users-dialog";

type Member = Awaited<
  ReturnType<typeof CompanyService.getMembers>
>["data"][number];

type UsersTableToolbarActionsProps = {
  table: Table<Member>;
};

export function UsersTableToolbarActions({
  table,
}: UsersTableToolbarActionsProps) {
  return (
    <div className="flex items-center gap-2">
      {table.getFilteredSelectedRowModel().rows.length > 0 && (
        <DeactivateUsersDialog
          users={table
            .getFilteredSelectedRowModel()
            .rows.map((row) => row.original)}
          onSuccess={() => table.toggleAllRowsSelected(false)}
        />
      )}
      <CreateUserSheet />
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
