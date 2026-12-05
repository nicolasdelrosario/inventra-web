"use client";

import { useStore } from "@tanstack/react-form-nextjs";
import { Plus, RotateCw } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import * as React from "react";

import { Button } from "@/components/ui/button";
import { FieldError } from "@/components/ui/field";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { Spinner } from "@/components/ui/spinner";
import { DEFAULT_LOCALE, MOVEMENT_TYPE_LABEL, MovementReason, MovementType } from "@/core/constants";
import { Routes } from "@/core/routes";
import { MovementForm } from "@/models/movements/components/movement-form";
import { useCreateMovementForm } from "@/models/movements/forms";
import {
  MovementCatalogConflictError,
  MovementReferenceConflictError,
  MovementResultUnavailableError,
  useCreateMovement,
} from "@/models/movements/queries";
import { createMovementSchema, type RetryableMovement, retryableMovementSchema } from "@/models/movements/schemas";
import { getWarehouseSelectionRejection } from "@/models/warehouses/movement-conflict";
import type { Warehouse } from "@/server/db/schema";

const noopSubscribe = () => () => {};
const quantities = new Intl.NumberFormat(DEFAULT_LOCALE);

type Props = {
  storageKey: string;
  warehouses: Pick<Warehouse, "id" | "name">[];
};

export function CreateMovementSheet({ storageKey, warehouses }: Props) {
  const [open, setOpen] = React.useState(false);
  const [receipt, setReceipt] = React.useState<RetryableMovement & { movementId: string }>();
  const [pendingOverride, setPendingOverride] = React.useState<RetryableMovement | null>();
  const submitting = React.useRef(false);
  const title = React.useRef<HTMLHeadingElement>(null);
  const { mutateAsync, isPending, error, reset, variables } = useCreateMovement();
  const referenceError = error instanceof MovementReferenceConflictError ? error : undefined;
  const warehouseRejection = React.useMemo(() => getWarehouseSelectionRejection(
    error, variables?.warehouseOriginId, variables?.warehouseDestinationId,
  ), [error, variables]);
  const router = useRouter();
  const readPending = React.useCallback(() => {
    try {
      return window.sessionStorage.getItem(storageKey);
    } catch {
      return null;
    }
  }, [storageKey]);
  const storedRequest = React.useSyncExternalStore(noopSubscribe, readPending, () => null);
  const pending = React.useMemo(() => {
    if (pendingOverride !== undefined) return pendingOverride;
    if (!storedRequest) return null;
    try {
      return retryableMovementSchema.safeParse(JSON.parse(storedRequest)).data ?? null;
    } catch {
      return null;
    }
  }, [pendingOverride, storedRequest]);
  const movement = receipt ?? pending;
  const origin = warehouses.find(({ id }) => id === movement?.warehouseOriginId);
  const destination = warehouses.find(({ id }) => id === movement?.warehouseDestinationId);

  React.useLayoutEffect(() => {
    if (open && movement) title.current?.focus();
  }, [open, movement]);

  function storePending(request: RetryableMovement | null) {
    setPendingOverride(request);
    try {
      if (request) window.sessionStorage.setItem(storageKey, JSON.stringify(request));
      else window.sessionStorage.removeItem(storageKey);
    } catch {
      // shortcut: blocked session storage limits recovery to this sheet instance, upgrade if offline storage is needed.
    }
  }

  async function submitMovement(request: RetryableMovement) {
    if (submitting.current) return;
    submitting.current = true;
    storePending(request);
    try {
      const saved = await mutateAsync(request);
      setReceipt({ ...request, movementId: saved.id });
      storePending(null);
      form.reset();
      router.refresh();
    } catch (error) {
      if (!(error instanceof MovementResultUnavailableError)) {
        title.current?.focus();
        form.reset(createMovementSchema.parse(request), { keepDefaultValues: true });
        storePending(null);
      }
    } finally {
      submitting.current = false;
    }
  }

  const form = useCreateMovementForm({
    defaultValues: {
      type: MovementType.ENTRY,
      reason: MovementReason.PURCHASE,

      referenceNumber: null,
      notes: null,

      warehouseOriginId: null,
      warehouseDestinationId: null,

      responsibleUserId: null,

      items: [
        {
          productId: "",
          variantId: "",
          lotId: null,
          quantity: 1,
          unitCostCents: null,
        },
      ],
    },
    onSubmit: (values) => submitMovement({ ...values, idempotencyKey: crypto.randomUUID() }),
  });
  const previousCatalogChanged = useStore(form.store, ({ values }) => {
    if (!(error instanceof MovementCatalogConflictError) || !variables) return false;
    return values.type !== variables.type || values.reason !== variables.reason ||
      values.items.length !== variables.items.length || values.items.some((item, index) =>
        item.productId !== variables.items[index]?.productId || item.variantId !== variables.items[index]?.variantId
      );
  });

  return (
    <Sheet
      open={open}
      onOpenChange={(next) => {
        if (!next && submitting.current) return;
        if (!next && receipt) {
          setReceipt(undefined);
          reset();
        }
        setOpen(next);
      }}
    >
      <SheetTrigger asChild>
        <Button variant="outline" size="sm">
          {pending ? <RotateCw /> : <Plus />}
          {pending ? "Movimiento pendiente" : "Nuevo movimiento"}
        </Button>
      </SheetTrigger>
      <SheetContent
        className="gap-4 data-[side=right]:w-full data-[side=right]:sm:max-w-lg"
        showCloseButton={!movement}
        onOpenAutoFocus={(event) => {
          if (movement && title.current) {
            event.preventDefault();
            title.current.focus();
          }
        }}
      >
        <SheetHeader className={movement ? "text-left" : "pr-10 text-left"}>
          <SheetTitle
            ref={title}
            tabIndex={-1}
            className="self-start rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            {receipt ? "Movimiento registrado" : pending ? "Confirmar movimiento" : "Registrar movimiento"}
          </SheetTitle>
          <SheetDescription>
            {movement
              ? `${MOVEMENT_TYPE_LABEL[movement.type]} · ${quantities.format(movement.items.length)} ${movement.items.length === 1 ? "partida" : "partidas"}`
              : "Registra una entrada, salida o transferencia de inventario."}
          </SheetDescription>
        </SheetHeader>
        {movement ? (
          <div className="flex flex-col gap-4 overflow-y-auto px-4">
            {(origin || destination || movement.referenceNumber) && (
              <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 border-y py-3 text-sm">
                {origin && (
                  <>
                    <dt className="text-muted-foreground">Origen</dt>
                    <dd className="min-w-0 font-medium wrap-anywhere">{origin.name}</dd>
                  </>
                )}
                {destination && (
                  <>
                    <dt className="text-muted-foreground">Destino</dt>
                    <dd className="min-w-0 font-medium wrap-anywhere">{destination.name}</dd>
                  </>
                )}
                {movement.referenceNumber && (
                  <>
                    <dt className="text-muted-foreground">Referencia</dt>
                    <dd className="min-w-0 font-medium wrap-anywhere">{movement.referenceNumber}</dd>
                  </>
                )}
              </dl>
            )}
            {pending && !isPending && (
              <FieldError id="movement-result-error" className="wrap-anywhere">
                {error?.message ?? "No se pudo confirmar el movimiento."}
              </FieldError>
            )}
            <SheetFooter className="gap-2 p-0 sm:space-x-0">
              <SheetClose asChild>
                <Button type="button" variant="outline" disabled={isPending}>
                  Cerrar
                </Button>
              </SheetClose>
              {receipt ? (
                <SheetClose asChild>
                  <Button asChild>
                    <Link href={`${Routes.movements.path}/${receipt.movementId}`}>Ver movimiento</Link>
                  </Button>
                </SheetClose>
              ) : pending && (
                <Button
                  type="button"
                  aria-disabled={isPending || undefined}
                  aria-describedby={isPending ? undefined : "movement-result-error"}
                  className="aria-disabled:opacity-50"
                  onClick={() => void submitMovement(pending)}
                >
                  {isPending ? <><Spinner aria-hidden="true" /> Confirmando…</> : "Reintentar el mismo movimiento"}
                </Button>
              )}
            </SheetFooter>
          </div>
        ) : (
          <MovementForm form={form} referenceError={referenceError} warehouseRejection={warehouseRejection}>
            {(warehouseBlocked) => (
              <>
                <FieldError className="wrap-anywhere">
                  {referenceError || warehouseRejection || previousCatalogChanged ? undefined : error?.message}
                </FieldError>
                <SheetFooter className="gap-2 pt-2 sm:space-x-0">
                  <SheetClose asChild>
                    <Button type="button" variant="outline">Cancelar</Button>
                  </SheetClose>
                  <Button
                    type="submit"
                    disabled={isPending}
                    aria-disabled={warehouseBlocked || undefined}
                    className="aria-disabled:opacity-50"
                  >
                    {isPending ? <><Spinner /> Registrando…</> : "Registrar"}
                  </Button>
                </SheetFooter>
              </>
            )}
          </MovementForm>
        )}
      </SheetContent>
    </Sheet>
  );
}
