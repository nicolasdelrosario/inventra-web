"use client";

import type { ColumnDef } from "@tanstack/react-table";
import {
  Activity,
  CalendarIcon,
  Check,
  CircleDashed,
  Ellipsis,
  MapPin,
  Text,
  User,
} from "lucide-react";
import * as React from "react";

import IfAllowed from "@/components/common/if-allowed";
import { DataTableColumnHeader } from "@/components/data-table/data-table-column-header";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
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
import { MembershipsService } from "@/models/memberships/mvc/service";
import { WarehousesService } from "@/models/warehouses/mvc/service";
import type { DataTableRowAction } from "@/types/data-table";

type Warehouses = Awaited<ReturnType<typeof WarehousesService.getAll>>;
type Warehouse = Warehouses["data"][number];
type Members = Awaited<ReturnType<typeof MembershipsService.get>>;

interface Props {
  members: Members;
  setRowAction: React.Dispatch<
    React.SetStateAction<DataTableRowAction<Warehouse> | null>
  >;
}

const statusOptions = [
  { label: "Activo", value: "true", icon: Check },
  { label: "Inactivo", value: "false", icon: CircleDashed },
];

export function getWarehousesTableColumns({
  members,
  setRowAction,
}: Props): ColumnDef<Warehouse>[] {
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
        <span className="font-medium">{row.original.name.trim() || "Almacén sin nombre"}</span>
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
      id: "department",
      accessorKey: "department",
      header: ({ column }) => (
        <DataTableColumnHeader column={column} label="Departamento" />
      ),
      cell: ({ row }) => row.original.department ?? "—",
      meta: {
        label: "Departamento",
        placeholder: "Buscar por departamento...",
        variant: "text",
        icon: MapPin,
      },
      enableColumnFilter: false,
    },

    {
      id: "province",
      accessorKey: "province",
      header: ({ column }) => (
        <DataTableColumnHeader column={column} label="Provincia" />
      ),
      cell: ({ row }) => row.original.province ?? "—",
      meta: {
        label: "Provincia",
        placeholder: "Buscar por provincia...",
        variant: "text",
        icon: MapPin,
      },
      enableColumnFilter: false,
    },

    {
      id: "district",
      accessorKey: "district",
      header: ({ column }) => (
        <DataTableColumnHeader column={column} label="Distrito" />
      ),
      cell: ({ row }) => row.original.district ?? "—",
      meta: {
        label: "Distrito",
        placeholder: "Buscar por distrito...",
        variant: "text",
        icon: MapPin,
      },
      enableColumnFilter: false,
    },

    {
      id: "responsibleUserId",
      accessorFn: (row) =>
        row.responsibleUserName
          ? `${row.responsibleUserName} ${row.responsibleUserLastName ?? ""}`.trim()
          : null,
      header: ({ column }) => (
        <DataTableColumnHeader column={column} label="Responsable" />
      ),
      cell: ({ row }) => {
        const {
          responsibleUserName,
          responsibleUserLastName,
          responsibleUserEmail,
          responsibleUserAvatar,
        } = row.original;

        if (!responsibleUserName) {
          return (
            <span className="text-muted-foreground">
              {row.original.responsibleUserId ? "No disponible" : "Sin responsable"}
            </span>
          );
        }

        const fullName = `${responsibleUserName} ${responsibleUserLastName ?? ""}`;
        const initials = `${responsibleUserName[0]}${
          responsibleUserLastName?.[0] ?? ""
        }`.toUpperCase();

        return (
          <div className="flex items-center gap-3">
            <Avatar className="size-8">
              <AvatarImage
                src={responsibleUserAvatar ?? undefined}
                alt={fullName}
              />
              <AvatarFallback className="text-xs">{initials}</AvatarFallback>
            </Avatar>

            <div className="flex flex-col">
              <span className="text-sm leading-none font-medium">
                {fullName}
              </span>

              {responsibleUserEmail && (
                <span className="text-xs text-muted-foreground">
                  {responsibleUserEmail}
                </span>
              )}
            </div>
          </div>
        );
      },
      meta: {
        label: "Responsable",
        variant: "multiSelect",
        icon: User,
        options: members.map((m) => ({
          label: `${m.name} ${m.paternalLastName} ${m.maternalLastName} · ${m.email}`,
          value: m.id,
        })),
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
      cell: ({ row }) => (
        <IfAllowed
          anyOf={[Permission.UPDATE_WAREHOUSE, Permission.DELETE_WAREHOUSE]}
        >
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                id={`warehouse-actions-${row.original.id}`}
                size="icon"
                variant="ghost"
                aria-label={`Acciones para ${row.original.name.trim() || "almacén sin nombre"}`}
              >
                <Ellipsis className="size-4" aria-hidden="true" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <IfAllowed permission={Permission.UPDATE_WAREHOUSE}>
                <DropdownMenuItem
                  onSelect={() => setRowAction({ row, variant: "update" })}
                >
                  Editar
                </DropdownMenuItem>
              </IfAllowed>
              <IfAllowed
                allOf={[
                  Permission.UPDATE_WAREHOUSE,
                  Permission.DELETE_WAREHOUSE,
                ]}
              >
                <DropdownMenuSeparator />
              </IfAllowed>
              <IfAllowed permission={Permission.DELETE_WAREHOUSE}>
                <DropdownMenuItem
                  onSelect={() => setRowAction({ row, variant: "delete" })}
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
