"use client";

import type { Table } from "@tanstack/react-table";
import { ArrowRightLeft, Download, SlidersHorizontal } from "lucide-react";
import * as React from "react";

import { Button } from "@/components/ui/button";
import { exportTableToCSV } from "@/lib/export";
import { AdjustStockSheet } from "@/models/stocks/components/adjust-stock-sheet";
import { TransferStockSheet } from "@/models/stocks/components/transfer-stock-sheet";
import type { StocksService } from "@/models/stocks/mvc/service";

type Stocks = Awaited<ReturnType<typeof StocksService.getAll>>;
type Stock = Stocks["data"][number];

type Props = { table: Table<Stock> };

export function StockTableToolbarActions({ table }: Props) {
  const [showAdjustSheet, setShowAdjustSheet] = React.useState(false);
  const [showTransferSheet, setShowTransferSheet] = React.useState(false);

  return (
    <div className="flex items-center gap-2">
      <AdjustStockSheet
        open={showAdjustSheet}
        onOpenChange={setShowAdjustSheet}
        stock={null}
      />
      <TransferStockSheet
        open={showTransferSheet}
        onOpenChange={setShowTransferSheet}
        stock={null}
      />
      <Button
        variant="outline"
        size="sm"
        onClick={() => setShowAdjustSheet(true)}
      >
        <SlidersHorizontal className="size-4" />
        Ajustar stock
      </Button>
      <Button
        variant="outline"
        size="sm"
        onClick={() => setShowTransferSheet(true)}
      >
        <ArrowRightLeft className="size-4" />
        Transferir stock
      </Button>
      <Button
        variant="outline"
        size="sm"
        onClick={() =>
          exportTableToCSV(table, {
            filename: "stock",
            excludeColumns: ["select", "actions"],
          })
        }
      >
        <Download className="size-4" />
        Exportar
      </Button>
    </div>
  );
}
