"use client";

import type { Table } from "@tanstack/react-table";
import { Download, X } from "lucide-react";
import * as React from "react";

import {
  ActionBar,
  ActionBarClose,
  ActionBarGroup,
  ActionBarItem,
  ActionBarSelection,
  ActionBarSeparator,
} from "@/components/ui/action-bar";
import { exportTableToCSV } from "@/lib/export";
import { CompanyService } from "@/models/companies/mvc/service";

import { DeactivateUsersDialog } from "./deactivate-users-dialog";

type Member = Awaited<
  ReturnType<typeof CompanyService.getMembers>
>["data"][number];

type UsersTableActionBarProps = {
  table: Table<Member>;
};

export function UsersTableActionBar({ table }: UsersTableActionBarProps) {
  const rows = table.getFilteredSelectedRowModel().rows;

  const selectedUsers = rows.map((r) => r.original);

  const onOpenChange = React.useCallback(
    (open: boolean) => {
      if (!open) table.toggleAllRowsSelected(false);
    },
    [table]
  );

  const onExport = React.useCallback(() => {
    exportTableToCSV(table, {
      excludeColumns: ["select", "actions"],
      onlySelected: true,
    });
  }, [table]);

  return (
    <ActionBar open={rows.length > 0} onOpenChange={onOpenChange}>
      <ActionBarSelection>
        <span className="font-medium">{rows.length}</span>
        <span>{rows.length === 1 ? "seleccionado" : "seleccionados"}</span>

        <ActionBarSeparator />

        <ActionBarClose>
          <X />
        </ActionBarClose>
      </ActionBarSelection>

      <ActionBarSeparator />

      <ActionBarGroup>
        <ActionBarItem onClick={onExport}>
          <Download />
          Exportar
        </ActionBarItem>

        {rows.length > 0 && (
          <DeactivateUsersDialog
            users={selectedUsers}
            onSuccess={() => {
              table.toggleAllRowsSelected(false);
            }}
          />
        )}
      </ActionBarGroup>
    </ActionBar>
  );
}
