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
import { MovementsService } from "@/models/movements/mvc/service";
import { WarehousesService } from "@/models/warehouses/mvc/service";
import type { DataTableRowAction } from "@/types/data-table";

type Movements = Awaited<ReturnType<typeof MovementsService.getAll>>;
type Warehouses = Awaited<ReturnType<typeof WarehousesService.get>>;
type Movement = Movements["data"][number];

type Props = {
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
  warehouses = [],
}: Props): ColumnDef<Movement>[] {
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
          onCheckedChange={(value) => table.toggleAllPageRowsSelected(!!value)}
        />
      ),
      cell: ({ row }) => (
        <Checkbox
          aria-label="Select row"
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
      accessorKey: "type",
      header: ({ column }) => (
        <DataTableColumnHeader column={column} label="Tipo" />
      ),
      cell: ({ cell }) => {
        const value = cell.getValue<MovementType>();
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
      accessorKey: "reason",
      header: ({ column }) => (
        <DataTableColumnHeader column={column} label="Motivo" />
      ),
      cell: ({ cell }) => {
        const value = cell.getValue<MovementReason>();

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
      enableColumnFilter: true,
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
      id: "userName",
      accessorKey: "userName",
      header: ({ column }) => (
        <DataTableColumnHeader column={column} label="Usuario" />
      ),
      cell: ({ cell }) => cell.getValue<string | null>() ?? "—",
      meta: {
        label: "Usuario",
        variant: "text",
        icon: User,
      },
      enableColumnFilter: false,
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
            <Button size="icon" variant="ghost">
              <Ellipsis className="size-4" />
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
