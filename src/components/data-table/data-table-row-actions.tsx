"use client";

import type { ColumnDef } from "@tanstack/react-table";
import { Ellipsis } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { DataTableRowAction } from "@/types/data-table";

export function getEditDeleteColumns<TData>({
  canUpdate,
  canDelete,
  getRowLabel,
  setRowAction,
}: {
  canUpdate: boolean;
  canDelete: boolean;
  getRowLabel: (row: TData) => string;
  setRowAction: (action: DataTableRowAction<TData>) => void;
}): ColumnDef<TData>[] {
  if (!canUpdate && !canDelete) return [];

  return [
    {
      id: "actions",
      size: 40,
      cell: ({ row }) => (
        <DropdownMenu modal={false}>
          <DropdownMenuTrigger asChild>
            <Button size="icon" variant="ghost" aria-label={`Acciones para ${getRowLabel(row.original)}`}>
              <Ellipsis className="size-4" aria-hidden="true" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            {canUpdate && (
              <DropdownMenuItem onSelect={() => setRowAction({ row, variant: "update" })}>
                Editar
              </DropdownMenuItem>
            )}
            {canUpdate && canDelete && <DropdownMenuSeparator />}
            {canDelete && (
              <DropdownMenuItem
                onSelect={() => setRowAction({ row, variant: "delete" })}
                className="text-destructive focus:text-destructive"
              >
                Eliminar
              </DropdownMenuItem>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      ),
    },
  ];
}
