"use client";

import { createContext, type ReactNode, useContext } from "react";

import { PURCHASE_ORDER_STATUSES_LABEL, type PurchaseOrderStatus } from "@/core/constants";
import { usePurchaseOrderReceiptOptions } from "@/models/purchase-orders/queries";

function useReceiptOptions(id: string, receiptPage: number, enabled: boolean) {
  const { data, error, isError, isFetching, refetch } = usePurchaseOrderReceiptOptions({
    variables: { id, receiptPage },
    enabled,
    staleTime: 0,
  });
  return { data, error, isError, isFetching, refetch };
}

const ReceiptQueryContext = createContext<ReturnType<typeof useReceiptOptions> | null>(null);

export function PurchaseOrderReceiptQueryProvider({
  id,
  receiptPage,
  enabled,
  children,
}: {
  id: string;
  receiptPage: number;
  enabled: boolean;
  children: ReactNode;
}) {
  const query = useReceiptOptions(id, receiptPage, enabled);

  return <ReceiptQueryContext.Provider value={query}>{children}</ReceiptQueryContext.Provider>;
}

export function usePurchaseOrderReceiptQuery() {
  const query = useContext(ReceiptQueryContext);
  if (!query) throw new Error("Falta el contexto de recepción de la orden.");
  return query;
}

export function PurchaseOrderReceiptStatus({ status }: { status: PurchaseOrderStatus }) {
  const { data } = usePurchaseOrderReceiptQuery();

  return (
    <p role="status" className="mt-2 text-muted-foreground">
      {PURCHASE_ORDER_STATUSES_LABEL[data?.status ?? status]}
    </p>
  );
}
