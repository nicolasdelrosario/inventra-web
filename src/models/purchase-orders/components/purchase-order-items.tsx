"use client";

import { formatSolesFromCents } from "@/lib/money";
import { usePurchaseOrderReceiptQuery } from "@/models/purchase-orders/components/purchase-order-receipt-query";
import type { PurchaseOrdersService } from "@/models/purchase-orders/mvc/service";

type Items = Awaited<ReturnType<typeof PurchaseOrdersService.get>>["items"];

export function PurchaseOrderItems({ initialItems, isDraft }: { initialItems: Items; isDraft: boolean }) {
  const { data } = usePurchaseOrderReceiptQuery();
  const items = data?.items ?? initialItems;

  return (
    <section aria-labelledby="order-items-heading" className="@container/order-items grid min-w-0 gap-3">
      <h2 id="order-items-heading" className="font-semibold">Partidas de la orden</h2>
      <div className="min-w-0 overflow-hidden rounded-lg border">
        <table
          role="table"
          aria-labelledby="order-items-heading"
          className="block w-full text-left text-sm @xl/order-items:table"
        >
          <thead role="rowgroup" className="sr-only border-b bg-muted/50 @xl/order-items:not-sr-only">
            <tr role="row">
              <th role="columnheader" scope="col" className="p-3">Producto / variante</th>
              <th role="columnheader" scope="col" className="p-3 text-right">Pedidas</th>
              <th role="columnheader" scope="col" className="p-3 text-right">Recibidas</th>
              <th role="columnheader" scope="col" className="p-3 text-right whitespace-nowrap">Costo unitario</th>
            </tr>
          </thead>
          <tbody role="rowgroup" className="block @xl/order-items:table-row-group">
            {items.map((item) => (
              <tr
                key={item.id}
                role="row"
                className="flex flex-wrap justify-between gap-x-4 gap-y-2.5 border-b p-3 last:border-0 @xl/order-items:table-row"
              >
                <th role="rowheader" scope="row" className="w-full min-w-0 text-left font-medium wrap-anywhere @xl/order-items:w-auto @xl/order-items:p-3">
                  <p>{item.productName}</p>
                  <p className="mt-1 text-xs font-normal text-muted-foreground">
                    {item.variantName ?? item.variantSku ?? "Variante no disponible"}
                    {item.variantName && item.variantSku && item.variantSku !== item.variantName && ` · ${item.variantSku}`}
                  </p>
                  {isDraft && !item.catalogActive && (
                    <p className="mt-1 text-xs font-normal text-destructive">
                      {item.variantId ? "Referencia inactiva para compras" : "Falta una variante activa"}
                    </p>
                  )}
                </th>
                <td role="cell" className="max-w-full wrap-anywhere tabular-nums @xl/order-items:p-3 @xl/order-items:text-right">
                  <span aria-hidden="true" className="block text-xs text-muted-foreground @xl/order-items:hidden">Pedidas</span>
                  {item.orderedQuantity}
                </td>
                <td role="cell" className="max-w-full wrap-anywhere tabular-nums @xl/order-items:p-3 @xl/order-items:text-right">
                  <span aria-hidden="true" className="block text-xs text-muted-foreground @xl/order-items:hidden">Recibidas</span>
                  {item.receivedQuantity}
                </td>
                <td role="cell" className="max-w-full wrap-anywhere tabular-nums @xl/order-items:p-3 @xl/order-items:text-right">
                  <span aria-hidden="true" className="block text-xs text-muted-foreground @xl/order-items:hidden">Costo unitario</span>
                  {formatSolesFromCents(item.unitCostCents)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
