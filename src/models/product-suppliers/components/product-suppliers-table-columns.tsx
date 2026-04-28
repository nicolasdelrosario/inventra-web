"use client";

import type { ColumnDef } from "@tanstack/react-table";
import { CalendarIcon, DollarSign, Ellipsis, Hash, Truck } from "lucide-react";
import * as React from "react";

import { DataTableColumnHeader } from "@/components/data-table/data-table-column-header";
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
import { formatSolesFromCents } from "@/lib/money";
import { ProductSuppliersService } from "@/models/product-suppliers/mvc/service";
import type { DataTableRowAction } from "@/types/data-table";

type ProductSuppliers = Awaited<
  ReturnType<typeof ProductSuppliersService.getByProduct>
>;
type ProductSupplier = ProductSuppliers["data"][number];

interface Props {
  setRowAction: React.Dispatch<
    React.SetStateAction<DataTableRowAction<ProductSupplier> | null>
  >;
}

export function getProductSuppliersTableColumns({
  setRowAction,
}: Props): ColumnDef<ProductSupplier>[] {
  return [
    {
      id: "select",
      header: ({ table }) => (
        <Checkbox
          aria-label="Seleccionar todas las filas"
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
      cell: ({ row }) => (
        <span className="font-medium">{row.getValue("supplierName")}</span>
      ),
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
        <DataTableColumnHeader column={column} label="Tiempo de entrega" />
      ),
      cell: ({ row }) => row.getValue("leadTimeDays") ?? "-",
      meta: {
        label: "Tiempo de entrega",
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
        row.original.lastPriceCents
          ? formatSolesFromCents(row.original.lastPriceCents)
          : "-",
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

    {
      id: "actions",
      cell: ({ row }) => {
        return (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button size="icon" variant="ghost">
                <Ellipsis className="size-4" />
              </Button>
            </DropdownMenuTrigger>

            <DropdownMenuContent align="end">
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

              <DropdownMenuSeparator />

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
            </DropdownMenuContent>
          </DropdownMenu>
        );
      },
      size: 40,
    },
  ];
}
