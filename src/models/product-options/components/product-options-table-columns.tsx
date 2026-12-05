"use client";

import type { ColumnDef } from "@tanstack/react-table";
import { CalendarIcon, Tag } from "lucide-react";
import * as React from "react";

import { DataTableColumnHeader } from "@/components/data-table/data-table-column-header";
import { getEditDeleteColumns } from "@/components/data-table/data-table-row-actions";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { formatDate } from "@/lib/format";
import { ProductOptionsService } from "@/models/product-options/mvc/service";
import type { DataTableRowAction } from "@/types/data-table";

type ProductOptions = Awaited<
  ReturnType<typeof ProductOptionsService.getByProduct>
>;
type ProductOption = ProductOptions["data"][number];

interface Props {
  canUpdate: boolean;
  canDelete: boolean;
  setRowAction: React.Dispatch<
    React.SetStateAction<DataTableRowAction<ProductOption> | null>
  >;
}

export function getProductOptionsTableColumns({
  canUpdate,
  canDelete,
  setRowAction,
}: Props): ColumnDef<ProductOption>[] {
  return [
    {
      id: "select",
      header: ({ table }) => (
        <Checkbox
          aria-label="Seleccionar todas las filas de esta página"
          disabled={table.getRowModel().rows.length === 0}
          checked={
            table.getIsAllPageRowsSelected() ||
            (table.getIsSomePageRowsSelected() && "indeterminate")
          }
          onCheckedChange={(v) => table.toggleAllPageRowsSelected(!!v)}
        />
      ),
      cell: ({ row }) => (
        <Checkbox
          aria-label="Seleccionar fila"
          checked={row.getIsSelected()}
          onCheckedChange={(v) => row.toggleSelected(!!v)}
        />
      ),
      enableSorting: false,
      enableHiding: false,
      size: 40,
    },

    {
      id: "name",
      accessorKey: "name",
      header: ({ column }) => (
        <DataTableColumnHeader column={column} label="Nombre" />
      ),
      cell: ({ row }) => (
        <span className="font-medium">{row.original.name || "Opción sin nombre"}</span>
      ),
      meta: {
        label: "Nombre",
        placeholder: "Buscar opción...",
        variant: "text",
        icon: Tag,
      },
      enableColumnFilter: true,
    },

    {
      id: "values",
      accessorKey: "values",
      header: ({ column }) => (
        <DataTableColumnHeader column={column} label="Valores" />
      ),
      cell: ({ row }) => {
        const values = row.original.values;

        if (!values.length)
          return <span className="text-muted-foreground">-</span>;

        return (
          <div className="flex flex-wrap gap-1">
            {values.map((v) => (
              <Badge key={v.id} variant="secondary">
                {v.value || "Valor vacío"}
              </Badge>
            ))}
          </div>
        );
      },
      enableSorting: false,
      enableColumnFilter: false,
    },

    {
      id: "createdAt",
      accessorKey: "createdAt",
      header: ({ column }) => (
        <DataTableColumnHeader column={column} label="Creado" />
      ),
      cell: ({ cell }) => formatDate(cell.getValue<Date>()),
      meta: {
        label: "Creado",
        variant: "dateRange",
        icon: CalendarIcon,
      },
      enableColumnFilter: true,
    },

    ...getEditDeleteColumns({ canUpdate, canDelete, setRowAction, getRowLabel: (row) => row.name || "opción sin nombre" }),
  ];
}
