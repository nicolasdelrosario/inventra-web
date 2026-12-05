"use client";

import type { Table } from "@tanstack/react-table";

import { TableExportActions } from "@/components/data-table/table-export-actions";
import { InviteMemberSheet } from "@/models/invitations/components/invite-member-sheet";
import { MembershipsService } from "@/models/memberships/mvc/service";

type Members = Awaited<ReturnType<typeof MembershipsService.getAll>>;
type Member = Members["data"][number];

type Props = {
  table: Table<Member>;
};

export function MembersTableToolbarActions({ table }: Props) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <InviteMemberSheet />
      <TableExportActions table={table} resource="members" filename="memberships" />
    </div>
  );
}
