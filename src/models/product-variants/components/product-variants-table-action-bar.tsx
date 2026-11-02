"use client";

import type { Table } from "@tanstack/react-table";
import { Download, X } from "lucide-react";
import { useCallback } from "react";

import {
  ActionBar,
  ActionBarClose,
  ActionBarGroup,
  ActionBarItem,
  ActionBarSelection,
  ActionBarSeparator,
} from "@/components/ui/action-bar";
import { exportTableToCSV } from "@/lib/export";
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
    <ActionBar open={rows.length > 0} onOpenChange={onOpenChange}>
      <ActionBarSelection>
        <span className="font-medium">{rows.length}</span>
        <span>{rows.length === 1 ? "seleccionado" : "seleccionados"}</span>

        <ActionBarSeparator />

        <ActionBarClose>
          <X />
        </ActionBarClose>
      </ActionBarSelection>

      <ActionBarSeparator />

      <ActionBarGroup>
        <ActionBarItem onClick={onExport}>
          <Download />
          Exportar selección visible
        </ActionBarItem>

        {rows.length > 0 && (
          <DeleteProductVariantsDialog
            productVariants={selectedProductOptions}
            onSuccess={() => table.toggleAllRowsSelected(false)}
          />
        )}
      </ActionBarGroup>
    </ActionBar>
  );
}
