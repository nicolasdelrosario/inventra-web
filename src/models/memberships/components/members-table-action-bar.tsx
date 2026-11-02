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
          Exportar selección visible
        </ActionBarItem>

        {rows.length > 0 && (
          <DeleteMembersDialog
            members={selectedMembers}
            onSuccess={() => {
              table.toggleAllRowsSelected(false);
            }}
          />
        )}
      </ActionBarGroup>
    </ActionBar>
  );
}
