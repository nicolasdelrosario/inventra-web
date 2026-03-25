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
import { CategoriesService } from "@/models/categories/mvc/service";
import type { DataTableRowAction } from "@/types/data-table";

type Categories = Awaited<ReturnType<typeof CategoriesService.getAll>>;
type Category = Categories["data"][number];

interface Props {
  setRowAction: React.Dispatch<
    React.SetStateAction<DataTableRowAction<Category> | null>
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

export function getCategoriesTableColumns({
  setRowAction,
}: Props): ColumnDef<Category>[] {
  return [
    {
      id: "select",
      header: ({ table }) => (
        <Checkbox
          aria-label="Select all"
          checked={
            table.getIsAllPageRowsSelected() ||
            (table.getIsSomePageRowsSelected() && "indeterminate")
          }
          onCheckedChange={(v) => table.toggleAllPageRowsSelected(!!v)}
        />
      ),
      cell: ({ row }) => (
        <Checkbox
          aria-label="Select row"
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
        <span className="font-medium">{row.getValue("name")}</span>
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
      id: "description",
      accessorKey: "description",
      header: ({ column }) => (
        <DataTableColumnHeader column={column} label="Descripción" />
      ),
      cell: ({ row }) => row.original.description ?? "—",
      meta: {
        label: "Descripción",
        placeholder: "Buscar por descripción...",
        variant: "text",
        icon: Text,
      },
    },

    {
      id: "parentName",
      accessorKey: "parentName",
      header: ({ column }) => (
        <DataTableColumnHeader column={column} label="Categoría padre" />
      ),
      cell: ({ row }) => row.original.parentName ?? "—",
      meta: {
        label: "Categoría padre",
      },
    },

    {
      id: "tags",
      accessorKey: "tags",
      header: ({ column }) => (
        <DataTableColumnHeader column={column} label="Tags" />
      ),
      cell: ({ row }) => {
        const tags = row.original.tags ?? [];

        if (tags.length === 0)
          return <span className="text-muted-foreground">—</span>;

        return (
          <div className="flex flex-wrap gap-1">
            {tags.map((tag) => {
              const option = colorOptions.find((o) => o.value === tag.color);

              return (
                <Badge key={tag.id} variant="outline">
                  <span
                    className={`mr-1 size-2 rounded-full ${option?.class ?? "bg-tag-gray"}`}
                  />
                  {tag.name}
                </Badge>
              );
            })}
          </div>
        );
      },
      meta: { label: "Tags" },
      enableSorting: false,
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
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button size="icon" variant="ghost">
                <Ellipsis className="size-4" />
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
        );
      },
      size: 40,
    },
  ];
}
