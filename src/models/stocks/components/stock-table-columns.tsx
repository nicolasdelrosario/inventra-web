"use client";

import type { ColumnDef, Row } from "@tanstack/react-table";
import {
  ArrowRightLeft,
  Box,
  Ellipsis,
  Hash,
  History,
  Package,
  SlidersHorizontal,
  Warehouse,
} from "lucide-react";
import Link from "next/link";
import * as React from "react";

import { DataTableColumnHeader } from "@/components/data-table/data-table-column-header";
import { TypographySmall } from "@/components/typography";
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
import type { ProductsService } from "@/models/products/mvc/service";
import type { StocksService } from "@/models/stocks/mvc/service";
import type { WarehousesService } from "@/models/warehouses/mvc/service";

type Stocks = Awaited<ReturnType<typeof StocksService.getAll>>;
type Products = Awaited<ReturnType<typeof ProductsService.getFilterOptions>>;
type Warehouses = Awaited<ReturnType<typeof WarehousesService.getFilterOptions>>;
type Stock = Stocks["data"][number];

function hasValidReferences({ productName, variantName, warehouseName }: Stock) {
  return productName !== null && variantName !== null && warehouseName !== null;
}

export type StockRowAction = {
  row: Row<Stock>;
  variant: "adjust" | "transfer";
};

type Props = {
  products: Products;
  warehouses: Warehouses;
  canAdjust: boolean;
  canReadLots: boolean;
  canReadKardex?: boolean;
  canTransfer: boolean;
  setRowAction: React.Dispatch<React.SetStateAction<StockRowAction | null>>;
};

export function getStockTableColumns({
  products = [],
  warehouses = [],
  canAdjust,
  canReadLots,
  canReadKardex = false,
  canTransfer,
  setRowAction,
}: Props): ColumnDef<Stock>[] {
  const columns: ColumnDef<Stock>[] = [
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
          aria-label="Seleccionar fila de stock"
          checked={row.getIsSelected()}
          onCheckedChange={(v) => row.toggleSelected(!!v)}
        />
      ),
      enableSorting: false,
      enableHiding: false,
      size: 40,
    },

    {
      id: "productId",
      accessorKey: "productName",
      header: ({ column }) => (
        <DataTableColumnHeader column={column} label="Producto" />
      ),
      cell: ({ row }) => hasValidReferences(row.original) ? (
        <TypographySmall>{row.original.productName}</TypographySmall>
      ) : (
        <div className="grid max-w-40 gap-1 whitespace-normal wrap-anywhere">
          <TypographySmall>{row.original.productName ?? "Producto no disponible"}</TypographySmall>
          <span className="text-xs text-muted-foreground">Referencias por revisar</span>
        </div>
      ),
      meta: {
        label: "Producto",
        variant: "multiSelect",
        options: products.map((p) => ({
          label: `${p.name} · ${p.sku}`,
          value: p.id,
        })),
        icon: Package,
      },
      enableColumnFilter: true,
    },

    {
      id: "productSku",
      accessorKey: "productSku",
      header: ({ column }) => (
        <DataTableColumnHeader column={column} label="SKU de producto" />
      ),
      cell: ({ row }) => (
        <span className="font-mono text-sm">
          {row.original.productSku ?? "—"}
        </span>
      ),
      meta: {
        label: "SKU de producto",
        icon: Hash,
      },
      enableColumnFilter: false,
    },

    {
      id: "variantName",
      accessorKey: "variantName",
      header: ({ column }) => (
        <DataTableColumnHeader column={column} label="Variante" />
      ),
      cell: ({ row }) =>
        row.original.variantName ?? (
          <span className="text-muted-foreground">—</span>
        ),
      meta: {
        label: "Variante",
        icon: Box,
      },
      enableColumnFilter: false,
    },

    {
      id: "variantSku",
      accessorKey: "variantSku",
      header: ({ column }) => (
        <DataTableColumnHeader column={column} label="SKU de variante" />
      ),
      cell: ({ row }) => (
        <span className="block max-w-40 font-mono text-sm whitespace-normal wrap-anywhere">
          {row.original.variantSku ?? "—"}
        </span>
      ),
      meta: {
        label: "SKU de variante",
        placeholder: "Buscar por SKU de variante...",
        variant: "text",
        icon: Hash,
      },
      enableColumnFilter: true,
    },

    {
      id: "warehouseId",
      accessorKey: "warehouseName",
      header: ({ column }) => (
        <DataTableColumnHeader column={column} label="Almacén" />
      ),
      cell: ({ row }) => row.original.warehouseName ?? "—",
      meta: {
        label: "Almacén",
        variant: "multiSelect",
        options: warehouses.map((w) => ({
          label: w.name,
          value: w.id,
        })),
        icon: Warehouse,
      },
      enableColumnFilter: true,
    },

    {
      id: "quantity",
      accessorKey: "quantity",
      header: ({ column }) => (
        <DataTableColumnHeader column={column} label="Cantidad" />
      ),
      cell: ({ row }) => (
        <Badge variant="secondary">{row.getValue<number>("quantity")}</Badge>
      ),
      meta: {
        label: "Cantidad",
        variant: "range",
        icon: Hash,
      },
      enableColumnFilter: true,
      filterFn: "inNumberRange",
    },

    {
      id: "reservedQuantity",
      accessorKey: "reservedQuantity",
      header: ({ column }) => (
        <DataTableColumnHeader column={column} label="Reservado" />
      ),
      cell: ({ row }) => (
        <Badge variant="outline">
          {row.getValue<number>("reservedQuantity")}
        </Badge>
      ),
      meta: {
        label: "Reservado",
        variant: "range",
        icon: Hash,
      },
      enableColumnFilter: true,
      filterFn: "inNumberRange",
    },

    {
      id: "available",
      accessorKey: "available",
      header: ({ column }) => (
        <DataTableColumnHeader
          column={column}
          label="Transferible"
          aria-describedby="stock-transferable-help"
        />
      ),
      cell: ({ cell }) => {
        const value = cell.getValue<number>();
        return (
          <Badge variant={value > 0 ? "default" : "destructive"}>{value}</Badge>
        );
      },
      meta: { label: "Transferible" },
      enableColumnFilter: false,
    },

    {
      id: "updatedAt",
      accessorKey: "updatedAt",
      header: ({ column }) => (
        <DataTableColumnHeader column={column} label="Actualizado" />
      ),
      cell: ({ cell }) => formatDate(cell.getValue<Date>()),
      meta: {
        label: "Actualizado",
        variant: "dateRange",
      },
      enableColumnFilter: false,
    },

    {
      id: "actions",
      cell: ({ row }) => {
        if (!hasValidReferences(row.original)) return null;
        const { id, hasLots, productName, variantName, variantSku, warehouseName } = row.original;
        const canAdjustPosition = canAdjust && !hasLots;
        const canOpenLots = canReadLots && hasLots;
        const canOpenHistory = canReadKardex;
        if (!canAdjustPosition && !canTransfer && !canOpenLots && !canOpenHistory) return null;

        const position = [productName, variantName, variantSku, warehouseName].filter(Boolean).join(", ");
        return (
          <DropdownMenu modal={false}>
            <DropdownMenuTrigger asChild>
              <Button
                id={`stock-actions-${id}`}
                size="icon"
                variant="ghost"
                aria-label={position ? `Acciones de stock de ${position}` : "Acciones de stock"}
              >
                <Ellipsis className="size-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              {canOpenLots && (
                <DropdownMenuItem asChild>
                  <Link href={{ pathname: Routes.batches.path, query: { stockId: id } }} prefetch={false}>
                    <Package className="mr-2 size-4" />
                    Ver lotes
                  </Link>
                </DropdownMenuItem>
              )}
              {canOpenHistory && (
                <DropdownMenuItem asChild>
                  <Link href={{ pathname: Routes.kardex.path, query: { stockId: id } }} prefetch={false}>
                    <History className="mr-2 size-4" />
                    Ver en Kardex
                  </Link>
                </DropdownMenuItem>
              )}
              {(canOpenLots || canOpenHistory) && (canAdjustPosition || canTransfer) && <DropdownMenuSeparator />}
              {canAdjustPosition && (
                <DropdownMenuItem
                  onSelect={() => setRowAction({ row, variant: "adjust" })}
                >
                  <SlidersHorizontal className="mr-2 size-4" />
                  Ajustar
                </DropdownMenuItem>
              )}
              {canAdjustPosition && canTransfer && <DropdownMenuSeparator />}
              {canTransfer && (
                <DropdownMenuItem
                  onSelect={() => setRowAction({ row, variant: "transfer" })}
                >
                  <ArrowRightLeft className="mr-2 size-4" />
                  Transferir
                </DropdownMenuItem>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        );
      },
      size: 40,
    },
  ];

  return canAdjust || canReadLots || canReadKardex || canTransfer
    ? columns
    : columns.filter((column) => column.id !== "actions");
}
