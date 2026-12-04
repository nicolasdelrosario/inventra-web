"use client";

import type { Table } from "@tanstack/react-table";
import { Download, X } from "lucide-react";
import { useCallback } from "react";

import IfAllowed from "@/components/common/if-allowed";
import {
  ActionBar,
  ActionBarClose,
  ActionBarGroup,
  ActionBarItem,
  ActionBarSelection,
  ActionBarSeparator,
} from "@/components/ui/action-bar";
import { exportTableToCSV } from "@/lib/export";
import { Permission } from "@/lib/rbac/permissions";
import { DeleteProductVariantsDialog } from "@/models/product-variants/components/delete-product-variants-dialog";
import { ProductVariantsService } from "@/models/product-variants/mvc/service";

type ProductVariants = Awaited<
  ReturnType<typeof ProductVariantsService.getByProduct>
>;
type ProductVariant = ProductVariants["data"][number];

type Props = { table: Table<ProductVariant> };

export function ProductVariantsTableActionBar({ table }: Props) {
  const rows = table.getFilteredSelectedRowModel().rows;
  const selectedProductOptions = rows.map((r) => r.original);

  const onOpenChange = useCallback(
    (open: boolean) => {
      if (!open) table.toggleAllRowsSelected(false);
    },
    [table]
  );

  const onExport = useCallback(() => {
    exportTableToCSV(table, {
      filename: "variantes-del-producto",
      excludeColumns: ["select", "actions"],
      onlySelected: true,
    });
  }, [table]);

  return (
    <ActionBar
      open={rows.length > 0}
      onOpenChange={onOpenChange}
      className="w-max max-w-[calc(100vw-1rem)] flex-wrap"
    >
      <ActionBarSelection>
        <span className="font-medium">{rows.length}</span>
        <span>{rows.length === 1 ? "seleccionado" : "seleccionados"}</span>

        <ActionBarSeparator />

        <ActionBarClose aria-label="Limpiar selección">
          <X aria-hidden="true" />
        </ActionBarClose>
      </ActionBarSelection>

      <ActionBarSeparator className="hidden sm:block" />

      <ActionBarGroup className="min-w-0 flex-wrap">
        <ActionBarItem onClick={onExport}>
          <Download />
          Exportar selección visible
        </ActionBarItem>

        {rows.length > 0 && (
          <IfAllowed permission={Permission.DELETE_VARIANT}>
            <DeleteProductVariantsDialog
              productVariants={selectedProductOptions}
              onSuccess={() => table.toggleAllRowsSelected(false)}
            />
          </IfAllowed>
        )}
      </ActionBarGroup>
    </ActionBar>
  );
}
