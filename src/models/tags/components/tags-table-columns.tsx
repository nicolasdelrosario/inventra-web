"use client";

import type { ColumnDef } from "@tanstack/react-table";
import {
  CalendarIcon,
  Check,
  CircleDashed,
  Ellipsis,
  Palette,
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
import { colorOptions } from "@/lib/colors";
import { formatDate } from "@/lib/format";
import { Permission } from "@/lib/rbac/permissions";
import { TagsService } from "@/models/tags/mvc/service";
import type { DataTableRowAction } from "@/types/data-table";

type Tags = Awaited<ReturnType<typeof TagsService.getAll>>;
type Tag = Tags["data"][number];

interface Props {
  setRowAction: React.Dispatch<
    React.SetStateAction<DataTableRowAction<Tag> | null>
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

export function getTagsTableColumns({ setRowAction }: Props): ColumnDef<Tag>[] {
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
        <span className="font-medium">{row.original.name.trim() || "Etiqueta sin nombre"}</span>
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
      id: "color",
      accessorKey: "color",

      header: ({ column }) => (
        <DataTableColumnHeader column={column} label="Color" />
      ),

      cell: ({ row }) => {
        const value = row.original.color ?? "gray";

        const option = colorOptions.find((o) => o.value === value);

        return (
          <Badge variant="outline">
            <span
              className={`mr-1 size-2 rounded-full ${option?.class ?? "bg-tag-gray"}`}
            />
            {option?.label ?? "Color anterior"}
          </Badge>
        );
      },

      meta: {
        label: "Color",
        variant: "multiSelect",
        icon: Palette,
        options: colorOptions,
      },

      enableColumnFilter: true,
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

      cell: ({ row }) => (
        <IfAllowed permission={Permission.MANAGE_TAGS}>
          <DropdownMenu modal={false}>
            <DropdownMenuTrigger asChild>
              <Button
                id={`tag-actions-${row.original.id}`}
                size="icon"
                variant="ghost"
                aria-label={`Acciones para ${row.original.name.trim() || "etiqueta sin nombre"}`}
              >
                <Ellipsis className="size-4" aria-hidden="true" />
              </Button>
            </DropdownMenuTrigger>

            <DropdownMenuContent align="end">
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

              <DropdownMenuSeparator />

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
            </DropdownMenuContent>
          </DropdownMenu>
        </IfAllowed>
      ),

      size: 40,
    },
  ];
}
