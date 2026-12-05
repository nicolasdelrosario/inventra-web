"use client";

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
} from "@/components/ui/sheet";
import { Spinner } from "@/components/ui/spinner";
import { DEFAULT_LOCALE, MovementType } from "@/core/constants";
import { Routes } from "@/core/routes";
import { Permission } from "@/lib/rbac/permissions";
import { useRBACContext } from "@/models/auth/components/rbac-context";
import { useProductVariantsOptions } from "@/models/product-variants/queries";
import { useProductOptions } from "@/models/products/queries";
import { TransferStockForm } from "@/models/stocks/components/transfer-stock-form";
import { useTransferStockForm } from "@/models/stocks/forms";
import type { StocksService } from "@/models/stocks/mvc/service";
import {
  TransferResultUnavailableError,
  useTransferStock,
} from "@/models/stocks/queries";
import {
  type RetryableTransferStock,
  retryableTransferStockSchema,
  transferStockSchema,
} from "@/models/stocks/schemas";
import { InactiveWarehouseDestinationError } from "@/models/warehouses/destination-conflict";
import { useWarehouses } from "@/models/warehouses/queries";

type Stocks = Awaited<ReturnType<typeof StocksService.getAll>>;
type Stock = Stocks["data"][number];
const quantities = new Intl.NumberFormat(DEFAULT_LOCALE);
const pendingTransferEvent = "inventra:pending-transfer-changed";

type Props = React.ComponentPropsWithRef<typeof Sheet> & {
  stock: Stock | null;
  storageKey: string;
  triggerId: string;
};

function subscribeToPendingTransfer(onChange: () => void) {
  window.addEventListener(pendingTransferEvent, onChange);
  return () => window.removeEventListener(pendingTransferEvent, onChange);
}

export function TransferStockSheet({ stock, storageKey, triggerId, ...props }: Props) {
  const { mutateAsync, isPending, error, reset, variables } =
    useTransferStock();
  const { can } = useRBACContext();
  const canReadMovements = can(Permission.READ_MOVEMENT);
  const [receipt, setReceipt] = React.useState<
    RetryableTransferStock & { movementId: string }
  >();
  const [unstoredTransfer, setUnstoredTransfer] = React.useState<RetryableTransferStock | null>();
  const submitting = React.useRef(false);
  const readPendingTransfer = React.useCallback(() => {
    try {
      return window.sessionStorage.getItem(storageKey);
    } catch {
      return null;
    }
  }, [storageKey]);
  const storedTransfer = React.useSyncExternalStore(
    subscribeToPendingTransfer,
    readPendingTransfer,
    () => null
  );
  const pending = React.useMemo(() => {
    if (unstoredTransfer !== undefined) return unstoredTransfer;
    if (!storedTransfer) return null;
    try {
      return retryableTransferStockSchema.safeParse(JSON.parse(storedTransfer)).data ?? null;
    } catch {
      return null;
    }
  }, [storedTransfer, unstoredTransfer]);
  const transfer = receipt ?? pending;
  const { data: warehouses } = useWarehouses({ enabled: Boolean(props.open && transfer) });
  const origin = warehouses?.find(({ id }) => id === transfer?.fromWarehouseId);
  const destination = warehouses?.find(
    ({ id }) => id === transfer?.toWarehouseId
  );
  const { data: productOptions } = useProductOptions({
    variables: { id: pending?.productId ?? "" },
    enabled: Boolean(props.open && pending),
  });
  const { data: variants } = useProductVariantsOptions({
    variables: { id: pending?.productId ?? "", selectedId: pending?.variantId },
    enabled: Boolean(props.open && pending),
  });
  const product = productOptions?.[0];
  const variant = variants?.find(({ id }) => id === pending?.variantId);
  const title = React.useRef<HTMLHeadingElement>(null);
  const rejection = React.useRef<HTMLDivElement>(null);
  const rejectedWarehouseId =
    error instanceof InactiveWarehouseDestinationError
      ? variables?.toWarehouseId
      : undefined;
  const router = useRouter();

  React.useLayoutEffect(() => {
    if (props.open && transfer) title.current?.focus();
  }, [props.open, transfer]);
  React.useEffect(() => {
    if (props.open && !transfer && error && !rejectedWarehouseId) rejection.current?.focus();
  }, [props.open, transfer, error, rejectedWarehouseId]);

  function storePendingTransfer(values: RetryableTransferStock | null) {
    try {
      if (values) window.sessionStorage.setItem(storageKey, JSON.stringify(values));
      else window.sessionStorage.removeItem(storageKey);
      setUnstoredTransfer(undefined);
      window.dispatchEvent(new Event(pendingTransferEvent));
    } catch {
      // shortcut: blocked session storage limits recovery to this sheet instance, upgrade if offline storage is needed.
      setUnstoredTransfer(values);
    }
  }

  async function submitTransfer(values: RetryableTransferStock) {
    if (submitting.current) return;
    submitting.current = true;
    storePendingTransfer(values);
    try {
      const movementId = await mutateAsync(values);
      setReceipt({ ...values, movementId });
      storePendingTransfer(null);
      form.reset();
      router.refresh();
    } catch (error) {
      if (!(error instanceof TransferResultUnavailableError)) {
        form.reset(transferStockSchema.parse(values), { keepDefaultValues: true });
        storePendingTransfer(null);
      }
    } finally {
      submitting.current = false;
    }
  }

  const form = useTransferStockForm({
    defaultValues: {
      productId: stock?.productId ?? "",
      variantId: stock?.variantId ?? "",
      fromWarehouseId: stock?.warehouseId ?? "",
      toWarehouseId: "",
      quantity: 0,
    },
    onSubmit: (values) => submitTransfer({ ...values, idempotencyKey: crypto.randomUUID() }),
  });

  return (
    <Sheet
      {...props}
      onOpenChange={(open) => {
        if (!open) {
          if (submitting.current) return;
          form.reset();
          reset();
          setReceipt(undefined);
        }
        props.onOpenChange?.(open);
      }}
    >
      <SheetContent
        className="gap-6 data-[side=right]:w-full data-[side=right]:sm:max-w-md"
        showCloseButton={!transfer}
        onOpenAutoFocus={(event) => {
          if (pending && title.current) {
            event.preventDefault();
            title.current.focus();
          }
        }}
        onCloseAutoFocus={(event) => {
          const trigger = document.getElementById(triggerId);
          if (!trigger) return;
          event.preventDefault();
          trigger.focus();
        }}
      >
        <SheetHeader className="text-left">
          <SheetTitle ref={title} tabIndex={-1}>
            {receipt ? "Transferencia registrada" : pending ? "Confirmar transferencia" : "Transferir stock"}
          </SheetTitle>
          <SheetDescription>
            {receipt
              ? `${quantities.format(receipt.quantity)} ${receipt.quantity === 1 ? "unidad transferida" : "unidades transferidas"}.`
              : pending
                ? `${quantities.format(pending.quantity)} ${pending.quantity === 1 ? "unidad solicitada" : "unidades solicitadas"}.`
                : "Consulta el saldo de origen antes de mover unidades."}
          </SheetDescription>
        </SheetHeader>
        {transfer && (origin || destination || (pending && product)) && (
          <dl className="mx-4 grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 border-y py-3 text-sm">
            {pending && product && (
              <>
                <dt className="text-muted-foreground">Producto</dt>
                <dd className="min-w-0 font-medium wrap-anywhere">
                  {product.name}{variant ? ` · ${variant.name}` : ""}
                </dd>
              </>
            )}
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
          </dl>
        )}
        {receipt ? (
          <SheetFooter className="mt-0 pt-0">
            {canReadMovements && (
              <SheetClose asChild>
                <Button asChild>
                  <Link href={`${Routes.movements.path}/${receipt.movementId}`}>
                    Ver movimiento
                  </Link>
                </Button>
              </SheetClose>
            )}
            <SheetClose asChild>
              <Button type="button" variant={canReadMovements ? "outline" : "default"}>
                Cerrar
              </Button>
            </SheetClose>
          </SheetFooter>
        ) : pending ? (
          <div className="flex flex-col gap-4 overflow-y-auto px-4">
            {!isPending && (
              <>
                <FieldError className="wrap-anywhere">
                  {error?.message ?? "No se pudo confirmar la transferencia."}
                </FieldError>
                {canReadMovements && (
                  <Link
                    href={{
                      pathname: Routes.movements.path,
                      query: {
                        type: MovementType.TRANSFER,
                        warehouseOriginId: pending.fromWarehouseId,
                        warehouseDestinationId: pending.toWarehouseId,
                      },
                    }}
                    target="_blank"
                    rel="noopener"
                    prefetch={false}
                    className="w-fit rounded-sm text-sm text-action-text underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-action-text"
                    aria-label="Consultar transferencias en otra pestaña"
                  >
                    Consultar transferencias
                  </Link>
                )}
              </>
            )}
            <SheetFooter className="gap-2 p-0 sm:space-x-0">
              <SheetClose asChild>
                <Button type="button" variant="outline" disabled={isPending}>
                  Cerrar
                </Button>
              </SheetClose>
              <Button type="button" disabled={isPending} onClick={() => void submitTransfer(pending)}>
                {isPending ? <><Spinner /> Confirmando…</> : "Reintentar la misma transferencia"}
              </Button>
            </SheetFooter>
          </div>
        ) : (
          <TransferStockForm
            form={form}
            isPending={isPending}
            onResetError={reset}
            rejectedWarehouseId={rejectedWarehouseId}
          >
            {(canSubmit) => (
              <>
                <FieldError ref={rejection} tabIndex={-1} className="wrap-anywhere">
                  {rejectedWarehouseId ? undefined : error?.message}
                </FieldError>
                <SheetFooter className="gap-2 pt-2 sm:space-x-0">
                  <SheetClose asChild>
                    <Button
                      type="button"
                      variant="outline"
                      disabled={isPending}
                    >
                      Cancelar
                    </Button>
                  </SheetClose>
                  <Button type="submit" disabled={isPending || !canSubmit}>
                    {isPending ? (
                      <span className="flex items-center gap-2">
                        <Spinner />
                        Transfiriendo…
                      </span>
                    ) : (
                      <span>Transferir</span>
                    )}
                  </Button>
                </SheetFooter>
              </>
            )}
          </TransferStockForm>
        )}
      </SheetContent>
    </Sheet>
  );
}
