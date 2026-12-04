"use client";

import type { ColumnDef } from "@tanstack/react-table";
import { CalendarIcon, Hash, Package } from "lucide-react";

import { DataTableColumnHeader } from "@/components/data-table/data-table-column-header";
import { Checkbox } from "@/components/ui/checkbox";
import { formatDate } from "@/lib/format";
import { formatSolesFromCents } from "@/lib/money";
import { LotsService } from "@/models/lots/mvc/service";
import { MovementItemsService } from "@/models/movement-items/mvc/service";
import { ProductsService } from "@/models/products/mvc/service";

type MovementItems = Awaited<
  ReturnType<typeof MovementItemsService.getByMovement>
>;
type Products = Awaited<ReturnType<typeof ProductsService.get>>;
type Lots = Awaited<ReturnType<typeof LotsService.get>>;
type MovementItem = MovementItems["data"][number];

type Props = {
  products: Products;
  lots: Lots;
};

export function getMovementItemsTableColumns({
  products,
  lots,
}: Props): ColumnDef<MovementItem>[] {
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
        icon: Package,
        options: products.map((p) => ({ label: p.name, value: p.id })),
      },
      enableColumnFilter: true,
    },

    {
      id: "variantName",
      accessorKey: "variantName",
      header: ({ column }) => (
        <DataTableColumnHeader column={column} label="Variante" />
      ),
      cell: ({ row }) => (
        <span>{row.getValue<string | null>("variantName") ?? "—"}</span>
      ),
      meta: {
        label: "Variante",
        variant: "text",
        icon: Package,
        placeholder: "Buscar variante...",
      },
      enableColumnFilter: false,
    },

    {
      id: "lotId",
      accessorKey: "lotNumber",
      header: ({ column }) => (
        <DataTableColumnHeader column={column} label="Lote" />
      ),
      cell: ({ row }) => (
        <span className="font-mono text-sm">
          {row.original.lotNumber ?? "—"}
        </span>
      ),
      meta: {
        label: "Lote",
        variant: "multiSelect",
        icon: Hash,
        options: lots.map((l) => ({ label: l.lotNumber, value: l.id })),
      },
      enableColumnFilter: true,
    },

    {
      id: "quantity",
      accessorKey: "quantity",
      header: ({ column }) => (
        <DataTableColumnHeader column={column} label="Cantidad" />
      ),
      cell: ({ row }) => <span>{row.getValue<number>("quantity")}</span>,
      meta: {
        label: "Cantidad",
        variant: "text",
      },
      enableColumnFilter: false,
    },

    {
      id: "unitCostCents",
      accessorKey: "unitCostCents",
      header: ({ column }) => (
        <DataTableColumnHeader column={column} label="Costo unitario" />
      ),
      cell: ({ row }) => {
        const value = row.original.unitCostCents;
        return value ? (
          <span>{formatSolesFromCents(value)}</span>
        ) : (
          <span className="text-muted-foreground">—</span>
        );
      },
      meta: {
        label: "Costo unitario",
        variant: "text",
      },
      enableColumnFilter: false,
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
  ];
}
