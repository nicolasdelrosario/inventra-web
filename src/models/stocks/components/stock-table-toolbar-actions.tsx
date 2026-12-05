"use client";

import type { Table } from "@tanstack/react-table";
import { ArrowRightLeft, SlidersHorizontal } from "lucide-react";
import * as React from "react";

import { TableExportActions } from "@/components/data-table/table-export-actions";
import { Button } from "@/components/ui/button";
import { AdjustStockSheet } from "@/models/stocks/components/adjust-stock-sheet";
import { TransferStockSheet } from "@/models/stocks/components/transfer-stock-sheet";
import type { StocksService } from "@/models/stocks/mvc/service";

type Stocks = Awaited<ReturnType<typeof StocksService.getAll>>;
type Stock = Stocks["data"][number];

type Props = {
  table: Table<Stock>;
  canAdjust: boolean;
  canTransfer: boolean;
  adjustmentStorageKey: string;
  transferStorageKey: string;
};

export function StockTableToolbarActions({
  table,
  canAdjust,
  canTransfer,
  adjustmentStorageKey,
  transferStorageKey,
}: Props) {
  const [showAdjustSheet, setShowAdjustSheet] = React.useState(false);
  const [showTransferSheet, setShowTransferSheet] = React.useState(false);

  return (
    <div className="flex flex-wrap items-center gap-2">
      {canAdjust && (
        <>
          <AdjustStockSheet
            triggerId="adjust-stock-trigger"
            storageKey={adjustmentStorageKey}
            open={showAdjustSheet}
            onOpenChange={setShowAdjustSheet}
            stock={null}
          />
          <Button
            id="adjust-stock-trigger"
            variant="outline"
            size="sm"
            onClick={() => setShowAdjustSheet(true)}
          >
            <SlidersHorizontal className="size-4" />
            Ajustar stock
          </Button>
        </>
      )}
      {canTransfer && (
        <>
          <TransferStockSheet
            triggerId="transfer-stock-trigger"
            open={showTransferSheet}
            onOpenChange={setShowTransferSheet}
            storageKey={transferStorageKey}
            stock={null}
          />
          <Button
            id="transfer-stock-trigger"
            variant="outline"
            size="sm"
            onClick={() => setShowTransferSheet(true)}
          >
            <ArrowRightLeft className="size-4" />
            Transferir stock
          </Button>
        </>
      )}
      <TableExportActions table={table} resource="stocks" filename="stocks" />
    </div>
  );
}
