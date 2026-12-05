"use client";

import type { ColumnDef } from "@tanstack/react-table";
import { CalendarIcon, DollarSign, Hash, Truck } from "lucide-react";
import * as React from "react";

import { DataTableColumnHeader } from "@/components/data-table/data-table-column-header";
import { getEditDeleteColumns } from "@/components/data-table/data-table-row-actions";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { formatDate } from "@/lib/format";
import { formatSolesFromCents } from "@/lib/money";
import { ProductSuppliersService } from "@/models/product-suppliers/mvc/service";
import { SupplierLink } from "@/models/suppliers/components/supplier-link";
import type { DataTableRowAction } from "@/types/data-table";

type ProductSuppliers = Awaited<
  ReturnType<typeof ProductSuppliersService.getByProduct>
>;
type ProductSupplier = ProductSuppliers["data"][number];

interface Props {
  canUpdate: boolean;
  canDelete: boolean;
  setRowAction: React.Dispatch<
    React.SetStateAction<DataTableRowAction<ProductSupplier> | null>
  >;
}

export function getProductSuppliersTableColumns({
  canUpdate,
  canDelete,
  setRowAction,
}: Props): ColumnDef<ProductSupplier>[] {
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
      id: "supplierName",
      accessorKey: "supplierName",
      header: ({ column }) => (
        <DataTableColumnHeader column={column} label="Proveedor" />
      ),
      cell: ({ row }) =>
        row.original.supplierName ? (
          <span className="inline-flex flex-wrap items-center gap-2">
            <SupplierLink supplierId={row.original.supplierId} name={row.original.supplierName} />
            {row.original.supplierActive === false && <Badge variant="secondary">Inactivo</Badge>}
          </span>
        ) : "—",
      meta: {
        label: "Proveedor",
        placeholder: "Buscar proveedor...",
        variant: "text",
        icon: Truck,
      },
      enableColumnFilter: true,
    },

    {
      id: "supplierSku",
      accessorKey: "supplierSku",
      header: ({ column }) => (
        <DataTableColumnHeader column={column} label="SKU" />
      ),
      cell: ({ row }) => row.getValue("supplierSku") || "-",
      meta: {
        label: "SKU",
        placeholder: "Buscar SKU...",
        variant: "text",
        icon: Hash,
      },
      enableColumnFilter: false,
    },

    {
      id: "leadTimeDays",
      accessorKey: "leadTimeDays",
      header: ({ column }) => (
        <DataTableColumnHeader column={column} label="Tiempo de entrega (días)" />
      ),
      cell: ({ row }) => row.getValue("leadTimeDays") ?? "-",
      meta: {
        label: "Tiempo de entrega (días)",
        variant: "text",
        icon: Truck,
      },
      enableColumnFilter: false,
    },

    {
      id: "lastPriceCents",
      accessorKey: "lastPriceCents",
      header: ({ column }) => (
        <DataTableColumnHeader column={column} label="Último precio" />
      ),
      cell: ({ row }) =>
        row.original.lastPriceCents === null
          ? "—"
          : formatSolesFromCents(row.original.lastPriceCents),
      meta: {
        label: "Último precio",
        variant: "text",
        icon: DollarSign,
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

    ...getEditDeleteColumns({
      canUpdate, canDelete, setRowAction, getRowLabel: (row) => row.supplierName ?? "proveedor del producto",
    }),
  ];
}
