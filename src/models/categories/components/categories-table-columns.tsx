"use client";

import type { ColumnDef } from "@tanstack/react-table";
import {
  Activity,
  CalendarIcon,
  Check,
  CircleDashed,
  Ellipsis,
  Folder,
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
import { CategoriesService } from "@/models/categories/mvc/service";
import { TagsService } from "@/models/tags/mvc/service";
import type { DataTableRowAction } from "@/types/data-table";

type Categories = Awaited<ReturnType<typeof CategoriesService.getAll>>;
type Tags = Awaited<ReturnType<typeof TagsService.get>>;
type Category = Categories["data"][number];

type Props = {
  tags: Tags;
  setRowAction: React.Dispatch<
    React.SetStateAction<DataTableRowAction<Category> | null>
  >;
};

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
  tags,
  setRowAction,
}: Props): ColumnDef<Category>[] {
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
        <span className="font-medium">{row.original.name.trim() || "Categoría sin nombre"}</span>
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
      enableColumnFilter: false,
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
        placeholder: "Buscar por categoría padre...",
        variant: "text",
        icon: Folder,
      },
      enableColumnFilter: false,
    },

    {
      id: "tagIds",
      accessorFn: (row) => row.tags,
      header: ({ column }) => (
        <DataTableColumnHeader column={column} label="Etiquetas" />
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
      meta: {
        label: "Etiquetas",
        variant: "multiSelect",
        options: tags.map((t) => {
          const colorOption = colorOptions.find((c) => c.value === t.color);
          return {
            label: t.name,
            value: t.id,
            icon: colorOption
              ? () => (
                  <span
                    className={`size-2 rounded-full ${colorOption.class}`}
                  />
                )
              : undefined,
          };
        }),
        icon: Palette,
      },
      enableSorting: false,
      enableColumnFilter: true,
      filterFn: (row, id, filterValue: string[]) => {
        const rowTags = row.getValue<{ name: string; id: string }[]>(id) ?? [];
        return (
          filterValue.length === 0 ||
          rowTags.some((t) => filterValue.includes(t.id))
        );
      },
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
        icon: Activity,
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
      cell: function CategoryActions({ row }) {
        const openingEditor = React.useRef(false);

        return (
          <IfAllowed
            anyOf={[Permission.UPDATE_CATEGORY, Permission.DELETE_CATEGORY]}
          >
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  id={`category-actions-${row.original.id}`}
                  size="icon"
                  variant="ghost"
                  aria-label={`Acciones para ${row.original.name.trim() || "categoría sin nombre"}`}
                >
                  <Ellipsis className="size-4" aria-hidden="true" />
                </Button>
              </DropdownMenuTrigger>

              <DropdownMenuContent
                align="end"
                onCloseAutoFocus={(event) => {
                  if (!openingEditor.current) return;
                  event.preventDefault();
                  openingEditor.current = false;
                }}
              >
                <IfAllowed permission={Permission.UPDATE_CATEGORY}>
                  <DropdownMenuItem
                    onSelect={() => {
                      openingEditor.current = true;
                      setRowAction({
                        row,
                        variant: "update",
                      });
                    }}
                  >
                    Editar
                  </DropdownMenuItem>
                </IfAllowed>
                <IfAllowed
                  allOf={[
                    Permission.UPDATE_CATEGORY,
                    Permission.DELETE_CATEGORY,
                  ]}
                >
                  <DropdownMenuSeparator />
                </IfAllowed>
                <IfAllowed permission={Permission.DELETE_CATEGORY}>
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
