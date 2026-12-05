"use client";

import type { ColumnDef } from "@tanstack/react-table";
import {
  Activity,
  CalendarIcon,
  Check,
  CircleDashed,
  DollarSign,
  Ellipsis,
  Folder,
  Hash,
  Layers,
  Package,
  Palette,
  Text,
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
import { colorOptions } from "@/lib/colors";
import { formatDate } from "@/lib/format";
import { centsToSoles, formatSolesFromCents } from "@/lib/money";
import type { CategoriesService } from "@/models/categories/mvc/service";
import { ProductsService } from "@/models/products/mvc/service";
import { TagsService } from "@/models/tags/mvc/service";
import type { UnitsOfMeasureService } from "@/models/units-of-measure/mvc/service";
import type { DataTableRowAction } from "@/types/data-table";

type Products = Awaited<ReturnType<typeof ProductsService.getAll>>;
type Tags = Awaited<ReturnType<typeof TagsService.get>>;
type Categories = Awaited<ReturnType<typeof CategoriesService.get>>;
type UnitsOfMeasure = Awaited<ReturnType<typeof UnitsOfMeasureService.get>>;
type Product = Products["data"][number];

type Props = {
  tags: Tags;
  categories: Categories;
  unitsOfMeasure: UnitsOfMeasure;
  canUpdate: boolean;
  canDelete: boolean;
  setRowAction: React.Dispatch<
    React.SetStateAction<DataTableRowAction<Product> | null>
  >;
};

const statusOptions = [
  { label: "Activo", value: "true", icon: Check },
  { label: "Inactivo", value: "false", icon: CircleDashed },
];

export function getProductsTableColumns({
  tags = [],
  categories = [],
  unitsOfMeasure = [],
  canUpdate,
  canDelete,
  setRowAction,
}: Props): ColumnDef<Product>[] {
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
      id: "name",
      accessorKey: "name",
      header: ({ column }) => (
        <DataTableColumnHeader column={column} label="Nombre" />
      ),
      cell: ({ row }) => (
        <TypographySmall>{row.getValue("name")}</TypographySmall>
      ),
      meta: {
        label: "Nombre",
        placeholder: "Buscar por nombre...",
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
        <span className="font-mono text-sm">{row.getValue("sku")}</span>
      ),
      meta: {
        label: "SKU",
        placeholder: "Buscar por SKU...",
        variant: "text",
        icon: Hash,
      },
      enableColumnFilter: false,
    },

    {
      id: "categoryId",
      accessorKey: "categoryName",
      header: ({ column }) => (
        <DataTableColumnHeader column={column} label="Categoría" />
      ),
      cell: ({ row }) => row.original.categoryName ?? "—",
      meta: {
        label: "Categoría",
        variant: "multiSelect",
        options: categories.map((c) => ({
          label: c.name,
          value: c.id,
        })),
        icon: Folder,
      },
      enableColumnFilter: true,
    },

    {
      id: "unitOfMeasureId",
      accessorKey: "unitOfMeasureName",
      header: ({ column }) => (
        <DataTableColumnHeader column={column} label="Unidad" />
      ),
      cell: ({ row }) => row.original.unitOfMeasureName ?? "—",
      meta: {
        label: "Unidades",
        variant: "multiSelect",
        options: unitsOfMeasure.map((u) => ({
          label: u.name,
          value: u.id,
        })),
        icon: Package,
      },
      enableColumnFilter: true,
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
      id: "hasVariants",
      accessorKey: "hasVariants",
      header: ({ column }) => (
        <DataTableColumnHeader column={column} label="Variantes" />
      ),
      cell: ({ cell }) => {
        const value = cell.getValue<boolean>();
        return (
          <Badge variant={value ? "default" : "secondary"}>
            {value ? (
              <Check className="mr-1 size-3" />
            ) : (
              <CircleDashed className="mr-1 size-3" />
            )}
            {value ? "Sí" : "No"}
          </Badge>
        );
      },
      meta: {
        label: "Variantes",
        variant: "select",
        options: statusOptions,
        icon: Layers,
      },
      enableColumnFilter: true,
    },

    {
      id: "hasLots",
      accessorKey: "hasLots",
      header: ({ column }) => (
        <DataTableColumnHeader column={column} label="Lotes" />
      ),
      cell: ({ cell }) => {
        const value = cell.getValue<boolean>();
        return (
          <Badge variant={value ? "default" : "secondary"}>
            {value ? (
              <Check className="mr-1 size-3" />
            ) : (
              <CircleDashed className="mr-1 size-3" />
            )}
            {value ? "Sí" : "No"}
          </Badge>
        );
      },
      meta: {
        label: "Lotes",
        variant: "select",
        options: statusOptions,
        icon: Package,
      },
      enableColumnFilter: true,
    },

    {
      id: "tagIds",
      accessorFn: (row) => row.tags,
      header: ({ column }) => (
        <DataTableColumnHeader column={column} label="Etiquetas" />
      ),
      cell: ({ row }) => {
        const tags = row.original.tags ?? [];

        if (tags.length === 0)
          return <span className="text-muted-foreground">—</span>;

        return (
          <div className="flex flex-wrap gap-1">
            {tags.map((tag) => {
              const option = colorOptions.find((o) => o.value === tag.color);
              return (
                <Badge key={tag.id} variant="outline">
                  <span
                    className={`mr-1 size-2 rounded-full ${option?.class ?? "bg-tag-gray"}`}
                  />
                  {tag.name}
                </Badge>
              );
            })}
          </div>
        );
      },
      meta: {
        label: "Etiquetas",
        variant: "multiSelect",
        options: tags.map((t) => {
          const colorOption = colorOptions.find((c) => c.value === t.color);
          return {
            label: t.name,
            value: t.id,
            icon: colorOption
              ? () => (
                  <span
                    className={`size-2 rounded-full ${colorOption.class}`}
                  />
                )
              : undefined,
          };
        }),
        icon: Palette,
      },
      enableSorting: false,
      enableColumnFilter: true,
      filterFn: (row, id, filterValue: string[]) => {
        const rowTags = row.getValue<{ name: string; id: string }[]>(id) ?? [];
        return (
          filterValue.length === 0 ||
          rowTags.some((t) => filterValue.includes(t.id))
        );
      },
    },

    {
      id: "isActive",
      accessorKey: "isActive",
      header: ({ column }) => (
        <DataTableColumnHeader column={column} label="Estado" />
      ),
      cell: ({ cell }) => {
        const active = cell.getValue<boolean>();
        const option = statusOptions.find((o) => o.value === String(active));

        if (!option) return null;

        const Icon = option.icon;

        return (
          <Badge variant={active ? "default" : "secondary"}>
            <Icon className="mr-1 size-3" />
            {option.label}
          </Badge>
        );
      },
      meta: {
        label: "Estado",
        variant: "select",
        options: statusOptions,
        icon: Activity,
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
              <Button size="icon" variant="ghost" aria-label={`Acciones para ${row.original.name}, ${row.original.sku}`}>
                <Ellipsis className="size-4" aria-hidden="true" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
              <DropdownMenuItem asChild>
              <Link
                className="w-full"
                href={`${Routes.products.path}/${row.original.id}`}
              >
                Ver detalles
              </Link>
            </DropdownMenuItem>
            {(canUpdate || canDelete) && <DropdownMenuSeparator />}
            {canUpdate && <DropdownMenuItem
              onSelect={() => setRowAction({ row, variant: "update" })}
            >
              Editar
            </DropdownMenuItem>}
            {canUpdate && canDelete && <DropdownMenuSeparator />}
            {canDelete && <DropdownMenuItem
              onSelect={() => setRowAction({ row, variant: "delete" })}
              className="text-destructive focus:text-destructive"
            >
              Eliminar
            </DropdownMenuItem>}
          </DropdownMenuContent>
        </DropdownMenu>
      ),
      size: 40,
    },
  ];
}
