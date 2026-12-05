"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  type FormEvent,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  useTransition,
} from "react";
import { toast } from "sonner";
import * as z from "zod";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { FieldError } from "@/components/ui/field";
import { PurchaseOrderStatus } from "@/core/constants";
import { Routes } from "@/core/routes";
import { PurchaseOrderDraftConflict } from "@/models/purchase-orders/components/purchase-order-draft-conflict";
import {
  PurchaseOrderReceiptFields,
  type ReceiptAllocation,
  type ReceiptLotOption,
} from "@/models/purchase-orders/components/purchase-order-receipt-fields";
import { usePurchaseOrderReceiptQuery } from "@/models/purchase-orders/components/purchase-order-receipt-query";
import { PurchaseOrderDraftConflictError, PurchaseOrderTransitionUnconfirmedError } from "@/models/purchase-orders/errors";
import {
  PurchaseReceiptValidationError,
  usePurchaseOrderTransition,
  useReceivePurchaseOrder,
} from "@/models/purchase-orders/queries";
import { receivePurchaseOrderSchema } from "@/models/purchase-orders/schemas";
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
  orderHref: string;
  updatedAt: string;
  status: PurchaseOrderStatus;
  supplierActive: boolean;
  catalogReady: boolean;
  canSend: boolean;
  canCancel: boolean;
  canReceive: boolean;
  canReadLots: boolean;
  canReadMovements: boolean;
  warehouse: { id: string; name: string; isActive: boolean } | null;
  receiptStorageKey: string;
  items: Item[];
  lots: ReceiptLotOption[];
  draftActionsBlocked?: boolean;
  onDraftTransitionPending?: (pending: boolean) => void;
};

const noopSubscribe = () => () => {};
const storedReceiptSchema = receivePurchaseOrderSchema.extend({
  lotNames: z.record(z.uuid(), z.string()).optional().catch(undefined),
});
type PendingReceipt = z.infer<typeof storedReceiptSchema>;

function parseStoredReceipt(value: string | null | undefined) {
  if (!value) return null;
  try {
    return storedReceiptSchema.safeParse(JSON.parse(value)).data ?? null;
  } catch {
    return null;
  }
}

export function PurchaseOrderActions({
  id,
  orderHref,
  updatedAt,
  status,
  supplierActive,
  catalogReady,
  canSend,
  canCancel,
  canReceive: hasReceivePermission,
  canReadLots,
  canReadMovements,
  warehouse,
  receiptStorageKey,
  items,
  lots,
  draftActionsBlocked,
  onDraftTransitionPending,
}: Props) {
  const router = useRouter();
  const send = usePurchaseOrderTransition("send");
  const cancel = usePurchaseOrderTransition("cancel");
  const receive = useReceivePurchaseOrder();
  const [receiptDraft, setReceiptDraft] = useState<
    Record<string, ReceiptAllocation[]>
  >({});
  const [receiptOverride, setReceiptOverride] =
    useState<PendingReceipt | null>();
  const [receiptError, setReceiptError] = useState<string | null>(null);
  const receiptErrorRef = useRef<HTMLDivElement>(null);
  const [hasRetriedReceiptOptions, setHasRetriedReceiptOptions] = useState(false);
  const receiptOptionsStatusRef = useRef<HTMLParagraphElement>(null);
  const [confirmedMovementId, setConfirmedMovementId] = useState<string | null>(null);
  const receiptStatusRef = useRef<HTMLParagraphElement>(null);
  const [isPending, setIsPending] = useState(false);
  const [isRefreshing, startRefresh] = useTransition();
  const [transitionError, setTransitionError] = useState<PurchaseOrderTransitionUnconfirmedError>();
  const transitionErrorRef = useRef<HTMLDivElement>(null);
  const submittedTransition = useRef(false);
  const [conflictedRevision, setConflictedRevision] = useState<string>();
  const revisionAtConfirmation = useRef(updatedAt);
  const draftConflict = conflictedRevision === updatedAt;
  const draftTransitionBlocked = draftActionsBlocked || isPending || isRefreshing || draftConflict;
  const sendBlocked = draftTransitionBlocked || !supplierActive || !warehouse?.isActive || !catalogReady;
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
  const receiptOptions = usePurchaseOrderReceiptQuery();
  const currentStatus = receiptOptions.data?.status ?? status;
  const currentItems = receiptOptions.data?.items ?? items;
  const currentLots = receiptOptions.data?.lots ?? lots;
  const isRefreshingReceipt = !pendingReceipt && receiptOptions.isFetching;
  const receiptOptionsFailed = !pendingReceipt && receiptOptions.isError && !isRefreshingReceipt;
  const canBeginReceipt = currentStatus === PurchaseOrderStatus.SENT || currentStatus === PurchaseOrderStatus.PARTIAL;
  const showReceiptForm =
    hasReceivePermission && Boolean(pendingReceipt || (canBeginReceipt && warehouse));
  const showReceiptOptionsStatus = hasRetriedReceiptOptions ||
    (showReceiptForm && (isRefreshingReceipt || receiptOptionsFailed));
  useEffect(() => {
    if (receiptError) receiptErrorRef.current?.focus();
  }, [receiptError, showReceiptForm]);
  useEffect(() => {
    if (confirmedMovementId) receiptStatusRef.current?.focus();
  }, [confirmedMovementId]);
  useEffect(() => {
    if (transitionError) transitionErrorRef.current?.focus();
  }, [transitionError]);
  useLayoutEffect(() => {
    onDraftTransitionPending?.(isPending || isRefreshing);
  }, [onDraftTransitionPending, isPending, isRefreshing]);

  const pendingItems = currentItems
    .filter((item) => item.receivedQuantity < item.orderedQuantity || receiptDraft[item.id])
    .map((item) => {
      const remaining = Math.max(0, item.orderedQuantity - item.receivedQuantity);
      const availableLots = item.productHasLots
        ? currentLots.filter(
            (lot) =>
              lot.productId === item.productId &&
              lot.variantId === item.variantId
          )
        : [];
      let unavailableReason: string | null = null;
      if (!remaining) unavailableReason = "Esta partida ya está completa.";
      else if (!item.variantId) unavailableReason = "Esta partida no tiene una variante asignada.";
      else if (item.productHasLots && !availableLots.length)
        unavailableReason = "Aún no hay lotes para esta variante en el almacén de destino.";
      const allocations = receiptDraft[item.id] ??
        (unavailableReason ? [] : [{ id: item.id, quantity: "", lotId: "" }]);
      const hasUnavailableAllocation = item.productHasLots && allocations.some((row) =>
        Number(row.quantity) > 0 && row.lotId && !availableLots.some(({ id }) => id === row.lotId)
      );
      const allocated = allocations.reduce(
        (total, row) => total + Math.max(0, Number(row.quantity)),
        0
      );
      return { item, remaining, availableLots, allocations, allocated, unavailableReason, hasUnavailableAllocation };
    });
  const canSubmitNewReceipt = pendingItems.some(({ unavailableReason }) => !unavailableReason) &&
    pendingItems.every(({ allocated, remaining, unavailableReason, hasUnavailableAllocation }) =>
      allocated <= remaining && (!unavailableReason || allocated === 0) && !hasUnavailableAllocation
    );

  function storePendingReceipt(receipt: PendingReceipt | null) {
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

  function rememberDraftRevision(open: boolean) {
    if (open) {
      revisionAtConfirmation.current = updatedAt;
      submittedTransition.current = false;
    }
  }

  function restoreTransitionFocus(event: Event) {
    const notice = transitionErrorRef.current;
    if (submittedTransition.current && notice) {
      event.preventDefault();
      notice.focus();
    }
  }

  async function run(action: (expectedUpdatedAt: string) => Promise<unknown>, message: string) {
    if (draftTransitionBlocked) return;
    const expectedUpdatedAt = revisionAtConfirmation.current;
    submittedTransition.current = true;
    setIsPending(true);
    setTransitionError(undefined);
    try {
      await action(expectedUpdatedAt);
      toast.success(message);
    } catch (error) {
      if (error instanceof PurchaseOrderDraftConflictError) {
        setConflictedRevision(expectedUpdatedAt);
        return;
      }
      if (error instanceof PurchaseOrderTransitionUnconfirmedError) {
        setTransitionError(error);
      } else {
        toast.error(error instanceof Error ? error.message : "No se pudo completar la operación");
      }
    } finally {
      setIsPending(false);
    }
    startRefresh(() => router.refresh());
  }

  async function submitReceipt(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (storedReceipt === undefined || isRefreshingReceipt || receiptOptionsFailed || submittingReceipt.current) return;

    let data = pendingReceipt;
    if (!data) {
      if (!canSubmitNewReceipt) return;
      if (
        pendingItems.some(
          ({ item, allocations }) =>
            item.productHasLots &&
            allocations.some((row) => Number(row.quantity) > 0 && !row.lotId)
        )
      ) {
        setReceiptError("Selecciona un lote para cada cantidad recibida.");
        return;
      }
      const receivedItems = pendingItems.flatMap(({ item, allocations }) =>
        allocations
          .filter((row) => Number(row.quantity) > 0)
          .map((row) => ({
            purchaseOrderItemId: item.id,
            quantity: Number(row.quantity),
            lotId: item.productHasLots ? row.lotId || null : null,
          }))
      );
      if (!receivedItems.length) {
        setReceiptError("Indica al menos una cantidad recibida.");
        return;
      }
      const receivedLotIds = new Set(receivedItems.map(({ lotId }) => lotId));
      const lotNames = Object.fromEntries(
        currentLots
          .filter((lot) => receivedLotIds.has(lot.id))
          .map((lot) => [lot.id, lot.lotNumber])
      );
      data = {
        idempotencyKey: crypto.randomUUID(),
        items: receivedItems,
        lotNames,
      };
    }

    submittingReceipt.current = true;
    setIsPending(true);
    setReceiptError(null);
    setConfirmedMovementId(null);
    setHasRetriedReceiptOptions(false);
    storePendingReceipt(data);
    try {
      const { idempotencyKey, items } = data;
      const movementId = await receive.mutateAsync({ id, data: { idempotencyKey, items } });
      storePendingReceipt(null);
      setReceiptDraft({});
      setConfirmedMovementId(movementId);
    } catch (error) {
      if (!(error instanceof PurchaseReceiptValidationError)) {
        setReceiptError(error instanceof Error ? error.message : "No se pudo confirmar la recepción");
        return;
      }
      setReceiptError(error.message);
      storePendingReceipt(null);
      if (pendingReceipt) {
        const restoredDraft: Record<string, ReceiptAllocation[]> = {};
        for (const [index, item] of pendingReceipt.items.entries()) {
          (restoredDraft[item.purchaseOrderItemId] ??= []).push({
            id: `${item.purchaseOrderItemId}-${index}`,
            quantity: String(item.quantity),
            lotId: item.lotId ?? "",
            lotName: item.lotId ? pendingReceipt.lotNames?.[item.lotId] : undefined,
          });
        }
        setReceiptDraft(restoredDraft);
      }
      void receiptOptions.refetch();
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
            <AlertDialog onOpenChange={rememberDraftRevision}>
              <AlertDialogTrigger asChild>
                <Button disabled={sendBlocked}>
                  Registrar envío
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent className="w-[calc(100%-2rem)]" onCloseAutoFocus={restoreTransitionFocus}>
                <AlertDialogHeader>
                  <AlertDialogTitle>¿Registrar el envío?</AlertDialogTitle>
                  <AlertDialogDescription>
                    Confirma que ya enviaste la orden al proveedor. Inventra
                    registrará el envío y cerrará la edición del borrador.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Volver</AlertDialogCancel>
                  <AlertDialogAction
                    disabled={sendBlocked}
                    onClick={() =>
                      void run((expectedUpdatedAt) => send.mutateAsync({ id, expectedUpdatedAt }), "Envío registrado")
                    }
                  >
                    Confirmar envío
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          )}
          {canCancel && (
            <AlertDialog onOpenChange={rememberDraftRevision}>
              <AlertDialogTrigger asChild>
                <Button variant="outline" disabled={draftTransitionBlocked}>
                  Cancelar borrador
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent className="w-[calc(100%-2rem)]" onCloseAutoFocus={restoreTransitionFocus}>
                <AlertDialogHeader>
                  <AlertDialogTitle>¿Cancelar el borrador?</AlertDialogTitle>
                  <AlertDialogDescription>
                    La orden quedará cancelada y se cerrará la edición del
                    borrador.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Volver</AlertDialogCancel>
                  <AlertDialogAction
                    variant="destructive"
                    disabled={draftTransitionBlocked}
                    onClick={() =>
                      void run((expectedUpdatedAt) => cancel.mutateAsync({ id, expectedUpdatedAt }), "Borrador cancelado")
                    }
                  >
                    Confirmar cancelación
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          )}
        </div>
      )}
      {isDraft && draftConflict && <PurchaseOrderDraftConflict href={orderHref} />}
      {isDraft && transitionError && (
        <FieldError
          ref={transitionErrorRef}
          tabIndex={-1}
          className="max-w-prose scroll-my-20 justify-self-start rounded-sm text-sm focus:outline-2 focus:outline-offset-4 focus:outline-ring"
        >
          {transitionError.message} Revisa el estado de la orden antes de volver a intentarlo.
        </FieldError>
      )}
      {isDraft && canSend && !supplierActive && (
        <p className="text-sm text-muted-foreground">
          El proveedor debe estar activo para registrar el envío.
        </p>
      )}
      {isDraft && canSend && !warehouse && (
        <p className="text-sm text-muted-foreground">
          El borrador necesita un almacén de destino para registrar el envío.
        </p>
      )}
      {isDraft && canSend && warehouse?.isActive === false && (
        <p className="text-sm text-muted-foreground">
          Guarda un almacén activo en el borrador para registrar el envío.
        </p>
      )}
      {isDraft && canSend && !catalogReady && (
        <p className="text-sm text-muted-foreground">
          Guarda partidas con productos y variantes activos para registrar el envío.
        </p>
      )}
      {canBeginReceipt && hasReceivePermission && !showReceiptForm && !receiptError && (
        <p className="text-sm text-muted-foreground">
          La recepción requiere un almacén de destino asignado a la orden.
        </p>
      )}
      {confirmedMovementId && (
        <div className="flex min-w-0 flex-wrap items-center justify-between gap-3 border-t pt-4">
          <p
            ref={receiptStatusRef}
            role="status"
            tabIndex={-1}
            className="scroll-my-20 text-sm font-medium"
          >
            Recepción confirmada.
          </p>
          {canReadMovements && (
            <Button asChild variant="outline" size="sm">
              <Link href={`${Routes.movements.path}/${confirmedMovementId}`} prefetch={false}>
                Ver movimiento de la recepción
              </Link>
            </Button>
          )}
        </div>
      )}
      {showReceiptOptionsStatus && (
        <div className="flex flex-wrap items-center gap-2">
          <p
            ref={receiptOptionsStatusRef}
            role="status"
            tabIndex={-1}
            className="scroll-my-20 rounded-sm text-sm text-muted-foreground focus:outline-2 focus:outline-offset-4 focus:outline-ring"
          >
            {isRefreshingReceipt
              ? "Actualizando partidas y lotes…"
              : receiptOptionsFailed
                ? receiptOptions.error?.message
                : "Partidas y lotes actualizados."}
          </p>
          {receiptOptionsFailed && (
            <Button type="button" variant="outline" size="sm" onClick={() => {
              receiptOptionsStatusRef.current?.focus();
              setHasRetriedReceiptOptions(true);
              void receiptOptions.refetch();
            }}>
              Reintentar actualización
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
                  const item = currentItems.find(
                    (line) => line.id === requested.purchaseOrderItemId
                  );
                  const lotNumber = requested.lotId
                    ? (pendingReceipt.lotNames?.[requested.lotId] ??
                      currentLots.find((lot) => lot.id === requested.lotId)?.lotNumber)
                    : undefined;
                  return (
                    <li
                      key={index}
                      className="flex flex-wrap justify-between gap-x-4 gap-y-1 py-2"
                    >
                      <span>
                        {item?.productName ?? "Partida"}
                        {item?.variantName ? ` · ${item.variantName}` : ""}
                        {lotNumber ? ` · ${lotNumber}` : ""}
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
            pendingItems.map((line) => (
              <PurchaseOrderReceiptFields
                key={line.item.id}
                {...line}
                canReadLots={canReadLots}
                lotPosition={line.remaining > 0 && warehouse && line.item.variantId ? {
                  productId: line.item.productId,
                  productName: line.item.productName,
                  variantId: line.item.variantId,
                  variantName: line.item.variantName,
                  warehouseId: warehouse.id,
                  warehouseName: warehouse.name,
                } : undefined}
                disabled={storedReceipt === undefined || isPending || isRefreshingReceipt || receiptOptionsFailed}
                onChange={(allocations) => {
                  setReceiptError(null);
                  setReceiptDraft((current) => ({
                    ...current,
                    [line.item.id]: allocations,
                  }));
                }}
              />
            ))
          )}
          <FieldError ref={receiptErrorRef} tabIndex={-1} className="scroll-my-20 text-sm wrap-anywhere">{receiptError}</FieldError>
          <Button
            type="submit"
            className="aria-disabled:opacity-50 sm:justify-self-start"
            aria-disabled={isPending || undefined}
            disabled={
              storedReceipt === undefined ||
              isRefreshingReceipt ||
              receiptOptionsFailed ||
              (!pendingReceipt && !canSubmitNewReceipt)
            }
          >
            {isPending
              ? "Confirmando…"
              : isRefreshingReceipt
                ? "Actualizando orden…"
                : pendingReceipt
                  ? "Reintentar recepción"
                  : "Registrar recepción"}
          </Button>
        </form>
      )}
      {!showReceiptForm && hasReceivePermission && receiptError && (
        <FieldError ref={receiptErrorRef} tabIndex={-1} className="scroll-my-20 text-sm wrap-anywhere">{receiptError}</FieldError>
      )}
    </div>
  );
}
