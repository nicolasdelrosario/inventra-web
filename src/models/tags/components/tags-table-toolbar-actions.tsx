"use client";

import type { Table } from "@tanstack/react-table";

import { TableExportActions } from "@/components/data-table/table-export-actions";
import { CreateTagSheet } from "@/models/tags/components/create-tag-sheet";
import { TagsService } from "@/models/tags/mvc/service";

type Tags = Awaited<ReturnType<typeof TagsService.getAll>>;
type Tag = Tags["data"][number];

type Props = {
  table: Table<Tag>;
};

export function TagsTableToolbarActions({ table }: Props) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <CreateTagSheet />

      <TableExportActions table={table} resource="tags" filename="tags" />
    </div>
  );
}
