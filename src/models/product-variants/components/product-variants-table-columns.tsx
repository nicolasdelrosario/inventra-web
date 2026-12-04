"use client";

import type { ColumnDef } from "@tanstack/react-table";
import { CalendarIcon, DollarSign, Ellipsis, Hash, Text } from "lucide-react";
import * as React from "react";

import { DataTableColumnHeader } from "@/components/data-table/data-table-column-header";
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
import { centsToSoles, formatSolesFromCents } from "@/lib/money";
import { ProductVariantsService } from "@/models/product-variants/mvc/service";
import type { DataTableRowAction } from "@/types/data-table";

type ProductVariants = Awaited<
  ReturnType<typeof ProductVariantsService.getByProduct>
>;
type ProductVariant = ProductVariants["data"][number];

interface Props {
  setRowAction: React.Dispatch<
    React.SetStateAction<DataTableRowAction<ProductVariant> | null>
  >;
}

export function getProductVariantsTableColumns({
  setRowAction,
}: Props): ColumnDef<ProductVariant>[] {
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
      id: "name",
      accessorKey: "name",
      header: ({ column }) => (
        <DataTableColumnHeader column={column} label="Nombre" />
      ),
      cell: ({ row }) => (
        <span className="font-medium">{row.getValue("name")}</span>
      ),
      meta: {
        label: "Nombre",
        placeholder: "Buscar variante...",
        variant: "text",
        icon: Text,
      },
      enableColumnFilter: true,
    },

    {
      id: "sku",
      accessorKey: "sku",
      header: ({ column }) => (
        <DataTableColumnHeader column={column} label="SKU" />
      ),
      cell: ({ row }) => (
        <span className="text-muted-foreground">{row.getValue("sku")}</span>
      ),
      meta: {
        label: "SKU",
        variant: "text",
        icon: Hash,
      },
    },

    {
      id: "optionValues",
      accessorKey: "optionValues",
      header: ({ column }) => (
        <DataTableColumnHeader column={column} label="Atributos" />
      ),
      cell: ({ row }) => {
        const optionValues = row.original.optionValues;
        if (!optionValues.length)
          return <span className="text-muted-foreground">-</span>;
        return (
          <div className="flex flex-wrap gap-1">
            {optionValues.map((v) => (
              <Badge key={v.optionValueId} variant="outline">
                {v.value}
              </Badge>
            ))}
          </div>
        );
      },
      enableSorting: false,
    },

    {
      id: "costPriceCents",
      accessorFn: (row) => centsToSoles(row.costPriceCents),
      header: ({ column }) => (
        <DataTableColumnHeader column={column} label="Costo" />
      ),
      cell: ({ row }) => formatSolesFromCents(row.original.costPriceCents),
      meta: {
        label: "Costo",
        variant: "range",
        icon: DollarSign,
        unit: "S/",
      },
      enableColumnFilter: true,
      filterFn: "inNumberRange",
    },

    {
      id: "salePriceCents",
      accessorFn: (row) => centsToSoles(row.salePriceCents),
      header: ({ column }) => (
        <DataTableColumnHeader column={column} label="Venta" />
      ),
      cell: ({ row }) => formatSolesFromCents(row.original.salePriceCents),
      meta: {
        label: "Venta",
        variant: "range",
        icon: DollarSign,
        unit: "S/",
      },
      enableColumnFilter: true,
      filterFn: "inNumberRange",
    },

    {
      id: "isActive",
      accessorKey: "isActive",
      header: ({ column }) => (
        <DataTableColumnHeader column={column} label="Estado" />
      ),
      cell: ({ cell }) => {
        const value = cell.getValue<boolean>();
        return (
          <Badge variant={value ? "default" : "secondary"}>
            {value ? "Activo" : "Inactivo"}
          </Badge>
        );
      },
      meta: {
        label: "Estado",
        variant: "select",
        options: [
          { label: "Activo", value: "true" },
          { label: "Inactivo", value: "false" },
        ],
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
            <DropdownMenuItem
              onSelect={() => setRowAction({ row, variant: "update" })}
            >
              Editar
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onSelect={() => setRowAction({ row, variant: "delete" })}
              className="text-destructive focus:text-destructive"
            >
              Eliminar
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      ),
      size: 40,
    },
  ];
}
