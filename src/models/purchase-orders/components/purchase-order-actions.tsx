"use client";

import { useRouter } from "next/navigation";
import { type FormEvent, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { PurchaseOrderStatus } from "@/core/constants";
import {
  useCancelPurchaseOrder,
  useReceivePurchaseOrder,
  useSendPurchaseOrder,
} from "@/models/purchase-orders/queries";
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
  items: Item[];
  lots: {
    id: string;
    productId: string;
    variantId: string;
    lotNumber: string;
  }[];
};

export function PurchaseOrderActions({
  id,
  status,
  canSend,
  canCancel,
  canReceive: hasReceivePermission,
  items,
  lots,
}: Props) {
  const router = useRouter();
  const send = useSendPurchaseOrder();
  const cancel = useCancelPurchaseOrder();
  const receive = useReceivePurchaseOrder();
  const [quantities, setQuantities] = useState<Record<string, number>>({});
  const [lotIds, setLotIds] = useState<Record<string, string>>({});
  const [idempotencyKey, setIdempotencyKey] = useState<string | null>(null);
  const [isPending, setIsPending] = useState(false);
  const isDraft = status === PurchaseOrderStatus.DRAFT;
  const canReceive =
    hasReceivePermission &&
    (status === PurchaseOrderStatus.SENT ||
      status === PurchaseOrderStatus.PARTIAL);

  async function run(action: () => Promise<unknown>, message: string) {
    setIsPending(true);
    try {
      await action();
      toast.success(message);
      router.refresh();
      return true;
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "No se pudo completar la operación"
      );
      return false;
    } finally {
      setIsPending(false);
    }
  }

  async function submitReceipt(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const receivedItems = items.flatMap((item) => {
      const quantity = quantities[item.id] ?? 0;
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
      toast.error("Indica al menos una cantidad recibida");
      return;
    }
    const key = idempotencyKey ?? crypto.randomUUID();
    setIdempotencyKey(key);
    const succeeded = await run(
      () =>
        receive.mutateAsync({
          id,
          data: { idempotencyKey: key, items: receivedItems },
        }),
      "Recepción registrada"
    );
    if (succeeded) {
      setIdempotencyKey(null);
      setQuantities({});
      setLotIds({});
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
      {canReceive && (
        <form
          onSubmit={submitReceipt}
          className="grid gap-3 rounded-lg border p-4"
        >
          <h2 className="font-semibold">Registrar recepción</h2>
          {items
            .filter((item) => item.receivedQuantity < item.orderedQuantity)
            .map((item) => {
              const remaining = item.orderedQuantity - item.receivedQuantity;
              const availableLots = lots.filter(
                (lot) =>
                  lot.productId === item.productId &&
                  lot.variantId === item.variantId
              );
              return (
                <div
                  key={item.id}
                  className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_8rem_minmax(0,1fr)]"
                >
                  <span className="self-center text-sm">
                    {item.productName} · {item.variantName} — pendiente{" "}
                    {remaining}
                  </span>
                  <input
                    aria-label={`Cantidad recibida ${item.productName}`}
                    type="number"
                    min="0"
                    max={remaining}
                    step="1"
                    disabled={isPending || Boolean(idempotencyKey)}
                    value={quantities[item.id] ?? 0}
                    onChange={(event) =>
                      setQuantities((current) => ({
                        ...current,
                        [item.id]: Number(event.target.value),
                      }))
                    }
                    className="h-9 rounded-md border bg-background px-2"
                  />
                  {item.productHasLots ? (
                    <select
                      required={(quantities[item.id] ?? 0) > 0}
                      disabled={isPending || Boolean(idempotencyKey)}
                      aria-label={`Lote ${item.productName}`}
                      value={lotIds[item.id] ?? ""}
                      onChange={(event) =>
                        setLotIds((current) => ({
                          ...current,
                          [item.id]: event.target.value,
                        }))
                      }
                      className="h-9 rounded-md border bg-background px-2"
                    >
                      <option value="">Seleccionar lote</option>
                      {availableLots.map((lot) => (
                        <option key={lot.id} value={lot.id}>
                          {lot.lotNumber}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <span />
                  )}
                </div>
              );
            })}
          {idempotencyKey && !isPending && (
            <div
              role="status"
              className="grid gap-2 text-sm text-muted-foreground"
            >
              <p>
                La respuesta no se confirmó. Reintenta sin cambiar la recepción;
                si necesitas editarla, recarga la orden para comprobar su
                estado.
              </p>
              <Button
                type="button"
                variant="outline"
                onClick={() => window.location.reload()}
              >
                Recargar orden
              </Button>
            </div>
          )}
          <Button type="submit" disabled={isPending}>
            {isPending ? "Registrando…" : "Registrar recepción"}
          </Button>
        </form>
      )}
    </div>
  );
}
