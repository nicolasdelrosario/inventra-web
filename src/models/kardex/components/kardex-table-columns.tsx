"use client";

import type { ColumnDef } from "@tanstack/react-table";
import {
  ArrowDownToLine,
  ArrowUpFromLine,
  CalendarIcon,
  Hash,
  Package,
  Warehouse,
} from "lucide-react";
import Link from "next/link";

import { DataTableColumnHeader } from "@/components/data-table/data-table-column-header";
import { Badge } from "@/components/ui/badge";
import {
  MOVEMENT_REASON_LABEL,
  MovementReason,
  MovementType,
} from "@/core/constants";
import { Routes } from "@/core/routes";
import { formatDate } from "@/lib/format";
import { formatSolesFromCents } from "@/lib/money";
import { KardexService } from "@/models/kardex/mvc/service";
import type { ProductsService } from "@/models/products/mvc/service";
import type { WarehousesService } from "@/models/warehouses/mvc/service";

type Kardex = Awaited<ReturnType<typeof KardexService.getAll>>;
type Products = Awaited<ReturnType<typeof ProductsService.getFilterOptions>>;
type Warehouses = Awaited<ReturnType<typeof WarehousesService.getFilterOptions>>;

type KardexRow = Kardex["data"][number];

type Props = {
  products: Products;
  warehouses: Warehouses;
  canReadMovement: boolean;
};

const movementTypeConfig: Record<
  MovementType,
  {
    label: string;
    variant: "default" | "secondary" | "destructive";
  }
> = {
  entry: {
    label: "Entrada",
    variant: "default",
  },

  exit: {
    label: "Salida",
    variant: "destructive",
  },

  transfer: {
    label: "Transferencia",
    variant: "secondary",
  },
};

export function getKardexTableColumns({
  products,
  warehouses,
  canReadMovement,
}: Props): ColumnDef<KardexRow>[] {
  return [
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
      id: "movementReferenceNumber",
      accessorKey: "movementReferenceNumber",
      header: ({ column }) => (
        <DataTableColumnHeader column={column} label="Referencia" />
      ),
      cell: ({ row }) => {
        const { movementDetailId, movementReferenceNumber } = row.original;
        const reference = movementReferenceNumber?.trim();

        if (!canReadMovement || !movementDetailId) {
          return (
            <span className="block max-w-44 whitespace-normal wrap-anywhere">
              {reference || "—"}
            </span>
          );
        }

        return (
          <Link
            href={`${Routes.movements.path}/${movementDetailId}`}
            aria-label={reference ? `Ver movimiento ${reference}` : undefined}
            className="inline-block max-w-44 whitespace-normal text-action-text underline underline-offset-4 wrap-anywhere"
          >
            {reference || "Ver movimiento"}
          </Link>
        );
      },
      meta: {
        label: "Referencia",
        placeholder: "Buscar por referencia…",
        variant: "text",
        icon: Hash,
      },
      enableColumnFilter: true,
    },

    {
      id: "sequence",
      accessorKey: "sequence",
      header: ({ column }) => (
        <DataTableColumnHeader column={column} label="Secuencia por posición" />
      ),
      cell: ({ cell }) => {
        const sequence = cell.getValue<number | null>();
        return sequence == null ? (
          <Badge variant="outline">Legado sin secuencia</Badge>
        ) : (
          sequence
        );
      },
      meta: {
        label: "Secuencia por posición",
      },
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

        return <Badge variant={config.variant}>{config.label}</Badge>;
      },

      meta: {
        label: "Tipo",
        variant: "multiSelect",

        options: Object.values(MovementType).map((value) => ({
          label: movementTypeConfig[value].label,
          value,
        })),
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

        return MOVEMENT_REASON_LABEL[value] ?? "—";
      },

      meta: {
        label: "Motivo",
        variant: "multiSelect",

        options: Object.values(MovementReason).map((value) => ({
          label: MOVEMENT_REASON_LABEL[value],
          value,
        })),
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
        <span className="font-medium">{row.original.productName ?? "—"}</span>
      ),

      meta: {
        label: "Producto",
        variant: "multiSelect",

        options: products.map((product) => ({
          label: `${product.name} · ${product.sku}`,
          value: product.id,
        })),

        icon: Package,
      },

      enableColumnFilter: true,
    },

    {
      id: "variantSku",
      accessorKey: "variantSku",
      header: ({ column }) => (
        <DataTableColumnHeader column={column} label="SKU de variante" />
      ),
      cell: ({ row }) => {
        const { variantSku, variantName } = row.original;
        return (
          <div className="grid max-w-48 gap-0.5 whitespace-normal wrap-anywhere">
            <span className="font-mono text-sm">{variantSku ?? "—"}</span>
            {variantName && variantName !== variantSku && (
              <span className="text-xs text-muted-foreground">{variantName}</span>
            )}
          </div>
        );
      },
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

      cell: ({ cell }) => cell.getValue<string>(),

      meta: {
        label: "Almacén",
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
      id: "lotNumber",
      accessorKey: "lotNumber",

      header: ({ column }) => (
        <DataTableColumnHeader column={column} label="Lote" />
      ),

      cell: ({ cell }) => {
        const value = cell.getValue<string | null>();

        return value ?? "—";
      },

      meta: {
        label: "Lote",
      },
    },

    {
      id: "entryQuantity",
      accessorKey: "entryQuantity",

      header: ({ column }) => (
        <DataTableColumnHeader column={column} label="Entrada" />
      ),

      cell: ({ cell }) => {
        const value = cell.getValue<number>();

        if (value == null) {
          return <span className="text-muted-foreground">—</span>;
        }

        return (
          <div className="flex items-center gap-2 font-medium">
            <ArrowDownToLine className="size-4" />

            {value}
          </div>
        );
      },

      meta: {
        label: "Entrada",
      },
    },

    {
      id: "exitQuantity",
      accessorKey: "exitQuantity",

      header: ({ column }) => (
        <DataTableColumnHeader column={column} label="Salida" />
      ),

      cell: ({ cell }) => {
        const value = cell.getValue<number>();

        if (value == null) {
          return <span className="text-muted-foreground">—</span>;
        }

        return (
          <div className="flex items-center gap-2 font-medium">
            <ArrowUpFromLine className="size-4" />

            {value}
          </div>
        );
      },

      meta: {
        label: "Salida",
      },
    },

    {
      id: "balanceQuantity",
      accessorKey: "balanceQuantity",

      header: ({ column }) => (
        <DataTableColumnHeader column={column} label="Saldo" />
      ),

      cell: ({ cell }) => {
        const value = cell.getValue<number>();

        if (value == null) {
          return <span className="text-muted-foreground">—</span>;
        }

        return <span className="font-medium">{value}</span>;
      },

      meta: {
        label: "Saldo",
      },
    },

    {
      id: "unitCostCents",
      accessorKey: "unitCostCents",

      header: ({ column }) => (
        <DataTableColumnHeader column={column} label="Costo Unit." />
      ),

      cell: ({ cell }) => {
        const value = cell.getValue<number | null>();

        if (value == null) {
          return <span className="text-muted-foreground">—</span>;
        }

        return formatSolesFromCents(value);
      },

      meta: {
        label: "Costo Unit.",
      },
    },

    {
      id: "totalCostCents",
      accessorKey: "totalCostCents",

      header: ({ column }) => (
        <DataTableColumnHeader column={column} label="Costo Total" />
      ),

      cell: ({ cell }) => {
        const value = cell.getValue<number | string | null>();

        if (value == null) {
          return <span className="text-muted-foreground">—</span>;
        }

        return formatSolesFromCents(value);
      },

      meta: {
        label: "Costo Total",
      },
    },
  ];
}
