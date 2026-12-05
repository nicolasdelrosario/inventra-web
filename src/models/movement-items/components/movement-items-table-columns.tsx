"use client";

import type { ColumnDef } from "@tanstack/react-table";
import { CalendarIcon, Hash, Package } from "lucide-react";

import { DataTableColumnHeader } from "@/components/data-table/data-table-column-header";
import { Checkbox } from "@/components/ui/checkbox";
import { formatDate } from "@/lib/format";
import { formatSolesFromCents } from "@/lib/money";
import type { MovementItemsService } from "@/models/movement-items/mvc/service";

type MovementItems = Awaited<
  ReturnType<typeof MovementItemsService.getByMovement>
>;
type MovementItem = MovementItems["data"][number];
type FilterOptions = Awaited<ReturnType<typeof MovementItemsService.getFilterOptions>>;

function renderCost(value: number | string | null) {
  return value == null
    ? <span className="text-muted-foreground"><span aria-hidden="true">—</span><span className="sr-only">Sin importe</span></span>
    : <span className="tabular-nums">{formatSolesFromCents(value)}</span>;
}

export function getMovementItemsTableColumns({
  products,
  lots,
}: FilterOptions, canReadKardex: boolean): ColumnDef<MovementItem>[] {
  const appliedCostColumns: ColumnDef<MovementItem>[] = canReadKardex ? [
    {
      accessorKey: "appliedUnitCostCents",
      header: ({ column }) => <DataTableColumnHeader column={column} label="Costo unitario aplicado" />,
      cell: ({ row }) => renderCost(row.original.appliedUnitCostCents),
      meta: { label: "Costo unitario aplicado" },
      enableColumnFilter: false,
    },
    {
      accessorKey: "appliedTotalCostCents",
      header: ({ column }) => <DataTableColumnHeader column={column} label="Costo total aplicado" />,
      cell: ({ row }) => renderCost(row.original.appliedTotalCostCents),
      meta: { label: "Costo total aplicado" },
      enableColumnFilter: false,
    },
  ] : [];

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
        options: products,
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
      accessorKey: "variantSku",
      header: ({ column }) => (
        <DataTableColumnHeader column={column} label="SKU de variante" />
      ),
      cell: ({ row }) => (
        <span className="block max-w-40 font-mono text-sm whitespace-normal wrap-anywhere">
          {row.original.variantSku ?? "—"}
        </span>
      ),
      meta: { label: "SKU de variante" },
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
        options: lots,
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
        <DataTableColumnHeader column={column} label="Costo unitario de partida" />
      ),
      cell: ({ row }) => renderCost(row.original.unitCostCents),
      meta: {
        label: "Costo unitario de partida",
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
    ...appliedCostColumns,
  ];
}
