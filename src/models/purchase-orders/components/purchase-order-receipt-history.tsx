"use client";

import Link from "next/link";

import { Button } from "@/components/ui/button";
import { Routes } from "@/core/routes";
import { formatDateTime } from "@/lib/format";
import { usePurchaseOrderReceiptQuery } from "@/models/purchase-orders/components/purchase-order-receipt-query";
import { purchaseOrdersHref } from "@/models/purchase-orders/links";
import type { PurchaseOrdersService } from "@/models/purchase-orders/mvc/service";
import type { PurchaseOrdersSearchParams } from "@/models/purchase-orders/schemas";

type Props = {
  orderId: string;
  listSearch: PurchaseOrdersSearchParams;
  page: number;
  history: Awaited<ReturnType<typeof PurchaseOrdersService.getReceiptHistory>> | null;
  items: { id: string; productName: string; variantName: string | null }[];
};

export function PurchaseOrderReceiptHistory({
  orderId,
  listSearch,
  page,
  history,
  items,
}: Props) {
  const { data } = usePurchaseOrderReceiptQuery();
  const currentHistory = data ? data.history : history;
  if (!currentHistory) return null;

  const orderItems = new Map((data?.items ?? items).map((item) => [item.id, item]));
  const { receipts, hasNext } = currentHistory;
  const pageHref = (target: number) =>
    `${purchaseOrdersHref(listSearch, `${Routes.purchaseOrders.path}/${orderId}`, target)}#recepciones`;

  return (
    <section
      id="recepciones"
      aria-labelledby="recepciones-titulo"
      className="grid min-w-0 scroll-mt-16 gap-3 border-t pt-4"
    >
      <h2 id="recepciones-titulo" className="font-semibold">
        Historial de recepciones
      </h2>
      {receipts.length > 0 ? (
        <ol className="divide-y border-b">
          {receipts.map((receipt) => {
            const createdAt = new Date(receipt.createdAt);
            const date = formatDateTime(createdAt);
            return (
              <li key={receipt.id} className="min-w-0 py-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <time
                    dateTime={createdAt.toISOString()}
                    className="text-sm font-medium"
                  >
                    {date}
                  </time>
                  {receipt.movementId && (
                    <Button asChild size="sm" variant="outline">
                      <Link
                        href={`${Routes.movements.path}/${receipt.movementId}`}
                        prefetch={false}
                      >
                        Ver movimiento
                      </Link>
                    </Button>
                  )}
                </div>
                <ul className="mt-2 grid gap-2 text-sm">
                  {receipt.items.map((line) => {
                    const item = orderItems.get(line.orderItemId);
                    return (
                      <li
                        key={line.id}
                        className="grid grid-cols-[minmax(0,1fr)_auto] gap-2 sm:gap-4"
                      >
                        <div className="min-w-0 wrap-anywhere">
                          {item?.productName ?? "Partida"}
                          {item?.variantName && ` · ${item.variantName}`}
                          {line.lotNumber && (
                            <p className="text-muted-foreground">
                              Lote {line.lotNumber}
                            </p>
                          )}
                        </div>
                        <span className="tabular-nums">
                          {line.quantity}{" "}
                          {line.quantity === 1 ? "unidad" : "unidades"}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              </li>
            );
          })}
        </ol>
      ) : (
        <p className="text-sm text-muted-foreground">
          {page > 1
            ? "No hay recepciones en esta página."
            : "Aún no hay recepciones registradas."}
        </p>
      )}
      {(page > 1 || hasNext) && (
        <nav
          aria-label="Paginación de recepciones"
          className="flex flex-wrap gap-2"
        >
          {page > 1 && (
            <Button asChild size="sm" variant="outline">
              <Link
                href={pageHref(receipts.length ? page - 1 : 1)}
                prefetch={false}
              >
                {receipts.length
                  ? "Anterior"
                  : "Volver al inicio del historial"}
              </Link>
            </Button>
          )}
          {hasNext && (
            <Button asChild size="sm" variant="outline">
              <Link href={pageHref(page + 1)} prefetch={false}>
                Siguiente
              </Link>
            </Button>
          )}
        </nav>
      )}
    </section>
  );
}
