"use client";

import type { ColumnDef } from "@tanstack/react-table";
import {
  CalendarIcon,
  Check,
  CircleDashed,
  Ellipsis,
  Text,
} from "lucide-react";
import * as React from "react";

import IfAllowed from "@/components/common/if-allowed";
import { DataTableColumnHeader } from "@/components/data-table/data-table-column-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { formatDate } from "@/lib/format";
import { Permission } from "@/lib/rbac/permissions";
import { UnitsOfMeasureService } from "@/models/units-of-measure/mvc/service";
import type { DataTableRowAction } from "@/types/data-table";

type UnitsOfMeasure = Awaited<ReturnType<typeof UnitsOfMeasureService.getAll>>;

type UnitOfMeasure = UnitsOfMeasure["data"][number];

interface Props {
  setRowAction: React.Dispatch<
    React.SetStateAction<DataTableRowAction<UnitOfMeasure> | null>
  >;
}

const statusOptions = [
  {
    label: "Activo",
    value: "true",
    icon: Check,
  },
  {
    label: "Inactivo",
    value: "false",
    icon: CircleDashed,
  },
];

export function getUnitsOfMeasureTableColumns({
  setRowAction,
}: Props): ColumnDef<UnitOfMeasure>[] {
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
        <span className="font-medium">{row.original.name.trim() || "Unidad sin nombre"}</span>
      ),
      meta: {
        label: "Nombre",
        placeholder: "Buscar por nombre...",
        variant: "text",
        icon: Text,
      },
      enableColumnFilter: true,
    },

    {
      id: "symbol",
      accessorKey: "symbol",
      header: ({ column }) => (
        <DataTableColumnHeader column={column} label="Abreviación" />
      ),
      cell: ({ row }) => row.original.symbol.trim() || "—",
      meta: {
        label: "Abreviación",
        placeholder: "Buscar por abreviación...",
        variant: "text",
        icon: Text,
      },
      enableColumnFilter: false,
    },

    {
      id: "isActive",
      accessorKey: "isActive",

      header: ({ column }) => (
        <DataTableColumnHeader column={column} label="Estado" />
      ),

      cell: ({ cell }) => {
        const active = cell.getValue<boolean>();

        const option = statusOptions.find((o) => o.value === String(active));

        if (!option) return null;

        const Icon = option.icon;

        return (
          <Badge variant={active ? "default" : "secondary"}>
            <Icon className="mr-1 size-3" />
            {option.label}
          </Badge>
        );
      },

      meta: {
        label: "Estado",
        variant: "select",
        options: statusOptions,
      },

      enableColumnFilter: true,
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

    {
      id: "actions",
      cell: ({ row }) => {
        return (
          <IfAllowed anyOf={[Permission.UPDATE_UNIT, Permission.DELETE_UNIT]}>
            <DropdownMenu modal={false}>
              <DropdownMenuTrigger asChild>
                <Button
                  id={`unit-actions-${row.original.id}`}
                  size="icon"
                  variant="ghost"
                  aria-label={`Acciones para ${row.original.name.trim() || "unidad sin nombre"}`}
                >
                  <Ellipsis className="size-4" aria-hidden="true" />
                </Button>
              </DropdownMenuTrigger>

              <DropdownMenuContent align="end">
                <IfAllowed permission={Permission.UPDATE_UNIT}>
                  <DropdownMenuItem
                    onSelect={() =>
                      setRowAction({
                        row,
                        variant: "update",
                      })
                    }
                  >
                    Editar
                  </DropdownMenuItem>
                </IfAllowed>

                <IfAllowed
                  allOf={[Permission.UPDATE_UNIT, Permission.DELETE_UNIT]}
                >
                  <DropdownMenuSeparator />
                </IfAllowed>

                <IfAllowed permission={Permission.DELETE_UNIT}>
                  <DropdownMenuItem
                    onSelect={() =>
                      setRowAction({
                        row,
                        variant: "delete",
                      })
                    }
                    className="text-destructive focus:text-destructive"
                  >
                    Eliminar
                  </DropdownMenuItem>
                </IfAllowed>
              </DropdownMenuContent>
            </DropdownMenu>
          </IfAllowed>
        );
      },
      size: 40,
    },
  ];
}
