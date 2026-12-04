"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  type FormEvent,
  useCallback,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
  FieldTitle,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { PurchaseOrderStatus } from "@/core/constants";
import { Routes } from "@/core/routes";
import {
  PurchaseReceiptValidationError,
  useCancelPurchaseOrder,
  useReceivePurchaseOrder,
  useSendPurchaseOrder,
} from "@/models/purchase-orders/queries";
import {
  type ReceivePurchaseOrderSchema,
  receivePurchaseOrderSchema,
} from "@/models/purchase-orders/schemas";
import type { PurchaseOrderItem } from "@/server/db/schema";

type Item = Pick<
  PurchaseOrderItem,
  "id" | "productId" | "variantId" | "orderedQuantity" | "receivedQuantity"
> & {
  productName: string;
  productHasLots: boolean;
  variantName: string | null;
};

type Props = {
  id: string;
  status: PurchaseOrderStatus;
  canSend: boolean;
  canCancel: boolean;
  canReceive: boolean;
  canReadLots: boolean;
  receiptStorageKey: string;
  items: Item[];
  lots: {
    id: string;
    productId: string;
    variantId: string;
    lotNumber: string;
  }[];
};

const noopSubscribe = () => () => {};

function parseStoredReceipt(value: string | null | undefined) {
  if (!value) return null;
  try {
    return receivePurchaseOrderSchema.safeParse(JSON.parse(value)).data ?? null;
  } catch {
    return null;
  }
}

export function PurchaseOrderActions({
  id,
  status,
  canSend,
  canCancel,
  canReceive: hasReceivePermission,
  canReadLots,
  receiptStorageKey,
  items,
  lots,
}: Props) {
  const router = useRouter();
  const send = useSendPurchaseOrder();
  const cancel = useCancelPurchaseOrder();
  const receive = useReceivePurchaseOrder();
  const [quantities, setQuantities] = useState<Record<string, string>>({});
  const [lotIds, setLotIds] = useState<Record<string, string>>({});
  const [receiptOverride, setReceiptOverride] =
    useState<ReceivePurchaseOrderSchema | null>();
  const [receiptError, setReceiptError] = useState<string | null>(null);
  const [receiptConfirmed, setReceiptConfirmed] = useState(false);
  const [isPending, setIsPending] = useState(false);
  const submittingReceipt = useRef(false);
  const getStoredReceipt = useCallback(() => {
    try {
      return window.sessionStorage.getItem(receiptStorageKey);
    } catch {
      return null;
    }
  }, [receiptStorageKey]);
  const storedReceipt = useSyncExternalStore<string | null | undefined>(
    noopSubscribe,
    getStoredReceipt,
    () => undefined
  );
  const restoredReceipt = useMemo(
    () => parseStoredReceipt(storedReceipt),
    [storedReceipt]
  );
  const pendingReceipt =
    receiptOverride === undefined ? restoredReceipt : receiptOverride;
  const isDraft = status === PurchaseOrderStatus.DRAFT;
  const canBeginReceipt =
    status === PurchaseOrderStatus.SENT ||
    status === PurchaseOrderStatus.PARTIAL;
  const showReceiptForm =
    hasReceivePermission && (canBeginReceipt || Boolean(pendingReceipt));
  const pendingItems = items
    .filter((item) => item.receivedQuantity < item.orderedQuantity)
    .map((item) => ({
      item,
      availableLots: lots.filter(
        (lot) =>
          lot.productId === item.productId && lot.variantId === item.variantId
      ),
    }));
  const eligibleItems = pendingItems.filter(
    ({ item, availableLots }) =>
      !item.productHasLots || availableLots.length > 0
  );

  function storePendingReceipt(receipt: ReceivePurchaseOrderSchema | null) {
    setReceiptOverride(receipt);
    try {
      if (receipt)
        window.sessionStorage.setItem(
          receiptStorageKey,
          JSON.stringify(receipt)
        );
      else window.sessionStorage.removeItem(receiptStorageKey);
    } catch {
      // Keep the request in memory when session storage is unavailable.
    }
  }

  async function run(action: () => Promise<unknown>, message: string) {
    setIsPending(true);
    try {
      await action();
      toast.success(message);
      router.refresh();
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "No se pudo completar la operación"
      );
    } finally {
      setIsPending(false);
    }
  }

  async function submitReceipt(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (storedReceipt === undefined || submittingReceipt.current) return;

    let data = pendingReceipt;
    if (!data) {
      const receivedItems = eligibleItems.flatMap(({ item }) => {
        const quantity = Number(quantities[item.id] ?? 0);
        return quantity > 0
          ? [
              {
                purchaseOrderItemId: item.id,
                quantity,
                lotId: lotIds[item.id] || null,
              },
            ]
          : [];
      });
      if (!receivedItems.length) {
        setReceiptError("Indica al menos una cantidad recibida.");
        return;
      }
      data = { idempotencyKey: crypto.randomUUID(), items: receivedItems };
    }

    submittingReceipt.current = true;
    setIsPending(true);
    setReceiptError(null);
    setReceiptConfirmed(false);
    storePendingReceipt(data);
    try {
      await receive.mutateAsync({ id, data });
      storePendingReceipt(null);
      setQuantities({});
      setLotIds({});
      setReceiptConfirmed(true);
      router.refresh();
    } catch (error) {
      if (!(error instanceof PurchaseReceiptValidationError)) {
        setReceiptError("No se pudo confirmar la recepción");
        return;
      }
      setReceiptError(error.message);
      if (!pendingReceipt || error.isConflict) storePendingReceipt(null);
      if (error.isConflict) {
        if (pendingReceipt) {
          setQuantities(Object.fromEntries(
            pendingReceipt.items.map((item) => [
              item.purchaseOrderItemId,
              String(item.quantity),
            ])
          ));
          setLotIds(Object.fromEntries(
            pendingReceipt.items.map((item) => [
              item.purchaseOrderItemId,
              item.lotId ?? "",
            ])
          ));
        }
        router.refresh();
      }
    } finally {
      submittingReceipt.current = false;
      setIsPending(false);
    }
  }

  return (
    <div className="grid gap-4">
      {isDraft && (canSend || canCancel) && (
        <div className="flex flex-wrap gap-2">
          {canSend && (
            <Button
              disabled={isPending}
              onClick={() =>
                void run(() => send.mutateAsync(id), "Orden enviada")
              }
            >
              Enviar al proveedor
            </Button>
          )}
          {canCancel && (
            <Button
              variant="outline"
              disabled={isPending}
              onClick={() =>
                void run(() => cancel.mutateAsync(id), "Orden cancelada")
              }
            >
              Cancelar borrador
            </Button>
          )}
        </div>
      )}
      {showReceiptForm && (
        <form
          method="post"
          onSubmit={submitReceipt}
          className="grid gap-4 border-t pt-4"
        >
          <h2 className="font-semibold">
            {pendingReceipt ? "Confirmar recepción" : "Registrar recepción"}
          </h2>
          {pendingReceipt ? (
            <div className="grid gap-2 text-sm">
              {!isPending && (
                <p role="status" className="text-muted-foreground">
                  Reintenta esta misma recepción para confirmar el registro.
                </p>
              )}
              <ul className="divide-y border-y">
                {pendingReceipt.items.map((requested, index) => {
                  const item = items.find(
                    (line) => line.id === requested.purchaseOrderItemId
                  );
                  const lot = lots.find(
                    (option) => option.id === requested.lotId
                  );
                  return (
                    <li
                      key={index}
                      className="flex flex-wrap justify-between gap-x-4 gap-y-1 py-2"
                    >
                      <span>
                        {item?.productName ?? "Partida"}
                        {item?.variantName ? ` · ${item.variantName}` : ""}
                        {lot ? ` · ${lot.lotNumber}` : ""}
                      </span>
                      <span className="tabular-nums">
                        {requested.quantity}{" "}
                        {requested.quantity === 1 ? "unidad" : "unidades"}
                      </span>
                    </li>
                  );
                })}
              </ul>
            </div>
          ) : (
            pendingItems.map(({ item, availableLots }) => {
              const remaining = item.orderedQuantity - item.receivedQuantity;
              const needsLot = item.productHasLots && !availableLots.length;
              const disabled =
                storedReceipt === undefined || isPending || needsLot;
              return (
                <div
                  key={item.id}
                  className="grid min-w-0 items-start gap-3 border-b pb-3 sm:grid-cols-[minmax(0,1fr)_9rem_minmax(0,1fr)]"
                >
                  <div className="min-w-0 text-sm wrap-anywhere">
                    <p id={`receipt-item-${item.id}`} className="font-medium">
                      {item.productName}
                      {item.variantName ? ` · ${item.variantName}` : ""}
                    </p>
                    <p className="mt-1 text-muted-foreground tabular-nums">
                      {remaining}{" "}
                      {remaining === 1
                        ? "unidad pendiente"
                        : "unidades pendientes"}
                    </p>
                  </div>
                  <Field>
                    <FieldLabel htmlFor={`receipt-quantity-${item.id}`}>
                      Cantidad recibida
                    </FieldLabel>
                    <Input
                      id={`receipt-quantity-${item.id}`}
                      aria-describedby={`receipt-item-${item.id}`}
                      type="number"
                      min="0"
                      max={remaining}
                      step="1"
                      disabled={disabled}
                      value={quantities[item.id] ?? ""}
                      placeholder="0"
                      onChange={(event) => {
                        const value = event.currentTarget.value;
                        setQuantities((current) => ({
                          ...current,
                          [item.id]: value,
                        }));
                      }}
                    />
                  </Field>
                  {item.productHasLots && (
                    <Field className="min-w-0">
                      {needsLot ? (
                        <>
                          <FieldTitle>Lote</FieldTitle>
                          <FieldDescription>
                            Registra un lote para esta variante en el almacén de
                            destino.
                            {canReadLots && (
                              <>
                                {" "}
                                <Link href={Routes.batches.path}>
                                  Ver lotes
                                </Link>
                              </>
                            )}
                          </FieldDescription>
                        </>
                      ) : (
                        <>
                          <FieldLabel htmlFor={`receipt-lot-${item.id}`}>
                            Lote
                          </FieldLabel>
                          <Select
                            value={lotIds[item.id] ?? ""}
                            required={Number(quantities[item.id] ?? 0) > 0}
                            disabled={disabled}
                            onValueChange={(value) =>
                              setLotIds((current) => ({
                                ...current,
                                [item.id]: value,
                              }))
                            }
                          >
                            <SelectTrigger
                              id={`receipt-lot-${item.id}`}
                              aria-describedby={`receipt-item-${item.id}`}
                              className="w-full min-w-0"
                            >
                              <SelectValue placeholder="Seleccionar lote" />
                            </SelectTrigger>
                            <SelectContent>
                              {availableLots.map((lot) => (
                                <SelectItem key={lot.id} value={lot.id}>
                                  {lot.lotNumber}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </>
                      )}
                    </Field>
                  )}
                </div>
              );
            })
          )}
          <FieldError className="text-sm">{receiptError}</FieldError>
          <Button
            type="submit"
            className="sm:justify-self-start"
            disabled={
              storedReceipt === undefined ||
              isPending ||
              (!pendingReceipt && !eligibleItems.length)
            }
          >
            {isPending
              ? "Confirmando…"
              : pendingReceipt
                ? "Reintentar recepción"
                : "Registrar recepción"}
          </Button>
        </form>
      )}
      {!showReceiptForm && hasReceivePermission && receiptError && (
        <FieldError className="text-sm">{receiptError}</FieldError>
      )}
      {receiptConfirmed && (
        <p role="status" className="text-sm text-muted-foreground">
          Recepción confirmada.
        </p>
      )}
    </div>
  );
}
