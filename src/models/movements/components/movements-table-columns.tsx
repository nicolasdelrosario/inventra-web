"use client";

import type { ColumnDef } from "@tanstack/react-table";
import {
  ArrowDownToLine,
  ArrowLeftRight,
  ArrowUpFromLine,
  CalendarIcon,
  Ellipsis,
  Hash,
  User,
  Warehouse,
} from "lucide-react";
import Link from "next/link";
import * as React from "react";

import { DataTableColumnHeader } from "@/components/data-table/data-table-column-header";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  MOVEMENT_REASON_LABEL,
  MovementReason,
  MovementType,
} from "@/core/constants";
import { Routes } from "@/core/routes";
import { formatDate } from "@/lib/format";
import { MembershipsService } from "@/models/memberships/mvc/service";
import { MovementsService } from "@/models/movements/mvc/service";
import type { WarehousesService } from "@/models/warehouses/mvc/service";
import type { DataTableRowAction } from "@/types/data-table";

type Movements = Awaited<ReturnType<typeof MovementsService.getAll>>;
type Members = Awaited<ReturnType<typeof MembershipsService.get>>;
type Warehouses = Awaited<ReturnType<typeof WarehousesService.getFilterOptions>>;
type Movement = Movements["data"][number];

type Props = {
  members: Members;
  warehouses: Warehouses;
  setRowAction: React.Dispatch<
    React.SetStateAction<DataTableRowAction<Movement> | null>
  >;
};

const movementTypeConfig: Record<
  MovementType,
  {
    label: string;
    icon: React.ElementType;
    variant: "default" | "destructive" | "secondary";
  }
> = {
  [MovementType.ENTRY]: {
    label: "Entrada",
    icon: ArrowDownToLine,
    variant: "default",
  },
  [MovementType.EXIT]: {
    label: "Salida",
    icon: ArrowUpFromLine,
    variant: "destructive",
  },
  [MovementType.TRANSFER]: {
    label: "Transferencia",
    icon: ArrowLeftRight,
    variant: "secondary",
  },
};

const movementTypeOptions = Object.values(MovementType).map((value) => ({
  value,
  label: movementTypeConfig[value].label,
}));

const movementReasonOptions = Object.values(MovementReason).map((value) => ({
  value,
  label: MOVEMENT_REASON_LABEL[value],
}));

export function getMovementsTableColumns({
  members,
  warehouses = [],
}: Props): ColumnDef<Movement>[] {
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
          onCheckedChange={(value) => table.toggleAllPageRowsSelected(!!value)}
        />
      ),
      cell: ({ row }) => (
        <Checkbox
          aria-label="Seleccionar fila"
          checked={row.getIsSelected()}
          onCheckedChange={(value) => row.toggleSelected(!!value)}
        />
      ),
      enableSorting: false,
      enableHiding: false,
      size: 40,
    },

    {
      id: "type",
      accessorFn: (row) => movementTypeConfig[row.type].label,
      header: ({ column }) => (
        <DataTableColumnHeader column={column} label="Tipo" />
      ),
      cell: ({ row }) => {
        const value = row.original.type;
        const config = movementTypeConfig[value];
        const Icon = config.icon;

        return (
          <Badge variant={config.variant}>
            <Icon className="mr-1 size-3" />
            {config.label}
          </Badge>
        );
      },
      meta: {
        label: "Tipo",
        variant: "multiSelect",
        options: movementTypeOptions,
        icon: ArrowLeftRight,
      },
      enableColumnFilter: true,
    },

    {
      id: "reason",
      accessorFn: (row) => MOVEMENT_REASON_LABEL[row.reason] ?? "—",
      header: ({ column }) => (
        <DataTableColumnHeader column={column} label="Motivo" />
      ),
      cell: ({ row }) => {
        const value = row.original.reason;

        return (
          <span className="text-sm">{MOVEMENT_REASON_LABEL[value] ?? "—"}</span>
        );
      },
      meta: {
        label: "Motivo",
        variant: "multiSelect",
        options: movementReasonOptions,
        icon: ArrowLeftRight,
      },
      enableColumnFilter: true,
    },

    {
      id: "referenceNumber",
      accessorKey: "referenceNumber",
      header: ({ column }) => (
        <DataTableColumnHeader column={column} label="Referencia" />
      ),
      cell: ({ cell }) => {
        const value = cell.getValue<string | null>();

        return value ? (
          <span className="font-mono text-sm">{value}</span>
        ) : (
          <span className="text-muted-foreground">—</span>
        );
      },
      meta: {
        label: "Referencia",
        placeholder: "Buscar por referencia...",
        variant: "text",
        icon: Hash,
      },
      enableColumnFilter: false,
    },

    {
      id: "warehouseOriginId",
      accessorKey: "warehouseOriginName",
      header: ({ column }) => (
        <DataTableColumnHeader column={column} label="Origen" />
      ),
      cell: ({ row }) =>
        row.original.warehouseOriginName ?? (
          <span className="text-muted-foreground">—</span>
        ),
      meta: {
        label: "Almacén origen",
        variant: "multiSelect",
        options: warehouses.map((warehouse) => ({
          label: warehouse.name,
          value: warehouse.id,
        })),
        icon: Warehouse,
      },
      enableColumnFilter: true,
    },

    {
      id: "warehouseDestinationId",
      accessorKey: "warehouseDestinationName",
      header: ({ column }) => (
        <DataTableColumnHeader column={column} label="Destino" />
      ),
      cell: ({ row }) =>
        row.original.warehouseDestinationName ?? (
          <span className="text-muted-foreground">—</span>
        ),
      meta: {
        label: "Almacén destino",
        variant: "multiSelect",
        options: warehouses.map((warehouse) => ({
          label: warehouse.name,
          value: warehouse.id,
        })),
        icon: Warehouse,
      },
      enableColumnFilter: true,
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
          return <span className="text-muted-foreground">—</span>;
        }

        const fullName = `${responsibleUserName} ${responsibleUserLastName ?? ""}`;
        const initials = `${responsibleUserName[0]}${
          responsibleUserLastName?.[0] ?? ""
        }`.toUpperCase();

        return (
          <div className="flex min-w-0 items-center gap-3">
            <Avatar className="size-8 shrink-0">
              <AvatarImage
                src={responsibleUserAvatar ?? undefined}
                alt={fullName}
              />
              <AvatarFallback className="text-xs">{initials}</AvatarFallback>
            </Avatar>

            <div className="flex min-w-0 flex-col">
              <span className="truncate text-sm leading-none font-medium">
                {fullName}
              </span>

              {responsibleUserEmail && (
                <span className="truncate text-xs text-muted-foreground">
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
      id: "createdAt",
      accessorKey: "createdAt",
      header: ({ column }) => (
        <DataTableColumnHeader column={column} label="Fecha" />
      ),
      cell: ({ cell }) => formatDate(cell.getValue<Date>()),
      meta: {
        label: "Fecha",
        variant: "dateRange",
        icon: CalendarIcon,
      },
      enableColumnFilter: true,
    },

    {
      id: "actions",
      cell: ({ row }) => (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              size="icon"
              variant="ghost"
              aria-label={row.original.referenceNumber ? `Acciones del movimiento ${row.original.referenceNumber}` : "Acciones del movimiento"}
            >
              <Ellipsis className="size-4" aria-hidden="true" />
            </Button>
          </DropdownMenuTrigger>

          <DropdownMenuContent align="end">
            <DropdownMenuItem asChild>
              <Link href={`${Routes.movements.path}/${row.original.id}`}>
                Ver detalles
              </Link>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      ),
      size: 40,
    },
  ];
}
