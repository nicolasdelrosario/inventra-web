"use client";

import type { ColumnDef } from "@tanstack/react-table";
import {
  CalendarIcon,
  Check,
  CircleDashed,
  Ellipsis,
  Hash,
  Mail,
  MapPin,
  Phone,
  Text,
  User,
} from "lucide-react";
import Link from "next/link";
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
import { Routes } from "@/core/routes";
import { formatDate } from "@/lib/format";
import { Permission } from "@/lib/rbac/permissions";
import { SuppliersService } from "@/models/suppliers/mvc/service";
import type { DataTableRowAction } from "@/types/data-table";

type Suppliers = Awaited<ReturnType<typeof SuppliersService.getAll>>;
type Supplier = Suppliers["data"][number];

interface Props {
  setRowAction: React.Dispatch<
    React.SetStateAction<DataTableRowAction<Supplier> | null>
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

export function getSuppliersTableColumns({
  setRowAction,
}: Props): ColumnDef<Supplier>[] {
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
        <Link
          href={`${Routes.suppliers.path}/${row.original.id}`}
          className="inline-block max-w-60 whitespace-normal font-medium text-primary underline underline-offset-4 wrap-anywhere"
          prefetch={false}
        >
          {row.original.name}
        </Link>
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
      id: "contact",
      accessorKey: "contact",

      header: ({ column }) => (
        <DataTableColumnHeader column={column} label="Contacto" />
      ),

      cell: ({ row }) => row.original.contact ?? "—",

      meta: {
        label: "Contacto",
        placeholder: "Buscar por contacto...",
        variant: "text",
        icon: User,
      },

      enableColumnFilter: false,
    },

    {
      id: "ruc",
      accessorKey: "ruc",

      header: ({ column }) => (
        <DataTableColumnHeader column={column} label="RUC" />
      ),

      cell: ({ row }) => row.getValue("ruc"),

      meta: {
        label: "RUC",
        placeholder: "Buscar por RUC...",
        variant: "text",
        icon: Hash,
      },

      enableColumnFilter: false,
    },

    {
      id: "email",
      accessorKey: "email",

      header: ({ column }) => (
        <DataTableColumnHeader column={column} label="Email" />
      ),

      cell: ({ row }) => row.original.email ?? "—",

      meta: {
        label: "Email",
        placeholder: "Buscar por email...",
        variant: "text",
        icon: Mail,
      },

      enableColumnFilter: false,
    },

    {
      id: "phone",
      accessorKey: "phone",

      header: ({ column }) => (
        <DataTableColumnHeader column={column} label="Teléfono" />
      ),

      cell: ({ row }) => row.original.phone ?? "—",

      meta: {
        label: "Teléfono",
        placeholder: "Buscar por teléfono...",
        variant: "text",
        icon: Phone,
      },

      enableColumnFilter: false,
    },

    {
      id: "address",
      accessorKey: "address",

      header: ({ column }) => (
        <DataTableColumnHeader column={column} label="Dirección" />
      ),

      cell: ({ row }) => row.original.address ?? "—",

      meta: {
        label: "Dirección",
        placeholder: "Buscar por dirección...",
        variant: "text",
        icon: MapPin,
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

      cell: ({ row }) => (
        <IfAllowed
          anyOf={[Permission.UPDATE_SUPPLIER, Permission.DELETE_SUPPLIER]}
        >
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                size="icon"
                variant="ghost"
                aria-label={`Acciones para ${row.original.name}`}
              >
                <Ellipsis className="size-4" />
              </Button>
            </DropdownMenuTrigger>

            <DropdownMenuContent align="end">
              <IfAllowed permission={Permission.UPDATE_SUPPLIER}>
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
                allOf={[Permission.UPDATE_SUPPLIER, Permission.DELETE_SUPPLIER]}
              >
                <DropdownMenuSeparator />
              </IfAllowed>

              <IfAllowed permission={Permission.DELETE_SUPPLIER}>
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
      ),

      size: 40,
    },
  ];
}
