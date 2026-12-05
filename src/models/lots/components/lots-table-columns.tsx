"use client";

import type { ColumnDef } from "@tanstack/react-table";
import { CalendarIcon, Ellipsis, Hash, Package, Warehouse } from "lucide-react";
import Link from "next/link";
import * as React from "react";

import { DataTableColumnHeader } from "@/components/data-table/data-table-column-header";
import { TypographySmall } from "@/components/typography";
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
import { formatLotDate } from "@/models/lots/calendar";
import { LotsService } from "@/models/lots/mvc/service";
import type { ProductsService } from "@/models/products/mvc/service";
import type { WarehousesService } from "@/models/warehouses/mvc/service";
import type { DataTableRowAction } from "@/types/data-table";

type Lots = Awaited<ReturnType<typeof LotsService.getAll>>;
type Products = Awaited<ReturnType<typeof ProductsService.getFilterOptions>>;
type Warehouses = Awaited<ReturnType<typeof WarehousesService.getFilterOptions>>;
type Lot = Lots["data"][number];

type Props = {
  products: Products;
  warehouses: Warehouses;
  canReadKardex: boolean;
  canUpdate: boolean;
  canDelete: boolean;
  setRowAction: React.Dispatch<
    React.SetStateAction<DataTableRowAction<Lot> | null>
  >;
};

export function getLotsTableColumns({
  products = [],
  warehouses = [],
  canReadKardex,
  canUpdate,
  canDelete,
  setRowAction,
}: Props): ColumnDef<Lot>[] {
  const columns: ColumnDef<Lot>[] = [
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
      id: "lotNumber",
      accessorKey: "lotNumber",
      header: ({ column }) => (
        <DataTableColumnHeader column={column} label="Número de lote" />
      ),
      cell: ({ row }) => (
        <div className="flex flex-col gap-0.5">
          <span className="font-mono text-sm">{row.original.lotNumber}</span>
          <span className="max-w-40 font-mono text-xs whitespace-normal text-muted-foreground wrap-anywhere sm:hidden">
            {row.original.variantSku}
          </span>
        </div>
      ),
      meta: {
        label: "Número de lote",
        placeholder: "Buscar por número...",
        variant: "text",
        icon: Hash,
      },
      enableColumnFilter: true,
    },

    {
      id: "productId",
      accessorKey: "productName",
      header: ({ column }) => (
        <DataTableColumnHeader column={column} label="Producto" />
      ),
      cell: ({ row }) => (
        <TypographySmall>{row.original.productName}</TypographySmall>
      ),
      meta: {
        label: "Producto",
        variant: "multiSelect",
        options: products.map((p) => ({ label: `${p.name} · ${p.sku}`, value: p.id })),
        icon: Package,
      },
      enableColumnFilter: true,
    },

    {
      id: "variantLabel",
      accessorKey: "variantLabel",
      header: ({ column }) => (
        <DataTableColumnHeader column={column} label="Variante" />
      ),
      cell: ({ row }) => <TypographySmall>{row.original.variantLabel}</TypographySmall>,
      meta: { label: "Variante" },
    },

    {
      id: "warehouseId",
      accessorKey: "warehouseName",
      header: ({ column }) => (
        <DataTableColumnHeader column={column} label="Almacén" />
      ),
      cell: ({ row }) => (
        <TypographySmall>{row.original.warehouseName}</TypographySmall>
      ),
      meta: {
        label: "Almacén",
        variant: "multiSelect",
        options: warehouses.map((w) => ({ label: w.name, value: w.id })),
        icon: Warehouse,
      },
      enableColumnFilter: true,
    },

    {
      id: "initialQuantity",
      accessorKey: "initialQuantity",
      header: ({ column }) => (
        <DataTableColumnHeader column={column} label="Cant. inicial" />
      ),
      cell: ({ row }) => row.getValue("initialQuantity"),
      meta: {
        label: "Cantidad inicial",
        variant: "range",
        icon: Hash,
      },
      enableColumnFilter: true,
      filterFn: "inNumberRange",
    },

    {
      id: "currentQuantity",
      accessorKey: "currentQuantity",
      header: ({ column }) => (
        <DataTableColumnHeader column={column} label="Cant. actual" />
      ),
      cell: ({ row }) => row.getValue("currentQuantity"),
      meta: {
        label: "Cantidad actual",
        variant: "range",
        icon: Hash,
      },
      enableColumnFilter: true,
      filterFn: "inNumberRange",
    },

    {
      id: "manufactureDate",
      accessorKey: "manufactureDate",
      header: ({ column }) => (
        <DataTableColumnHeader column={column} label="Fabricación" />
      ),
      cell: ({ cell }) => {
        const value = cell.getValue<Date | null>();
        return value ? formatLotDate(value) : "—";
      },
      meta: {
        label: "Fecha fabricación",
        variant: "dateRange",
        icon: CalendarIcon,
      },
      enableColumnFilter: true,
    },

    {
      id: "expirationDate",
      accessorKey: "expirationDate",
      header: ({ column }) => (
        <DataTableColumnHeader column={column} label="Vencimiento" />
      ),
      cell: ({ cell }) => {
        const value = cell.getValue<Date | null>();
        return value ? formatLotDate(value) : "—";
      },
      meta: {
        label: "Fecha vencimiento",
        variant: "dateRange",
        icon: CalendarIcon,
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
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              size="icon"
              variant="ghost"
              aria-label={`Acciones del lote ${row.original.lotNumber} · ${row.original.variantLabel} · ${row.original.warehouseName}`}
            >
              <Ellipsis className="size-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            {canReadKardex && (
              <DropdownMenuItem asChild>
                <Link href={{ pathname: Routes.kardex.path, query: { lotId: row.original.id } }}>
                  Ver en Kardex
                </Link>
              </DropdownMenuItem>
            )}
            {canUpdate && (
              <DropdownMenuItem
                onSelect={() => setRowAction({ row, variant: "update" })}
              >
                Editar
              </DropdownMenuItem>
            )}
            {(canReadKardex || canUpdate) && canDelete && <DropdownMenuSeparator />}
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
      size: 40,
    },
  ];

  return canReadKardex || canUpdate || canDelete
    ? columns
    : columns.filter((column) => column.id !== "actions");
}
