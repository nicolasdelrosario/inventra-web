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
import { TransferStockForm } from "@/models/stocks/components/transfer-stock-form";
import { useTransferStockForm } from "@/models/stocks/forms";
import type { StocksService } from "@/models/stocks/mvc/service";
import {
  TransferResultUnavailableError,
  useTransferStock,
} from "@/models/stocks/queries";
import type { TransferStockSchema } from "@/models/stocks/schemas";
import { InactiveWarehouseDestinationError } from "@/models/warehouses/destination-conflict";
import { useWarehouses } from "@/models/warehouses/queries";

type Stocks = Awaited<ReturnType<typeof StocksService.getAll>>;
type Stock = Stocks["data"][number];
const quantities = new Intl.NumberFormat(DEFAULT_LOCALE);

type Props = React.ComponentPropsWithRef<typeof Sheet> & {
  stock: Stock | null;
};

export function TransferStockSheet({ stock, ...props }: Props) {
  const { mutateAsync, isPending, error, reset, variables } =
    useTransferStock();
  const { can } = useRBACContext();
  const canReadMovements = can(Permission.READ_MOVEMENT);
  const [receipt, setReceipt] = React.useState<
    Pick<
      TransferStockSchema,
      "quantity" | "fromWarehouseId" | "toWarehouseId"
    > & {
      movementId?: string;
    }
  >();
  const { data: warehouses } = useWarehouses({ enabled: Boolean(receipt) });
  const origin = warehouses?.find(({ id }) => id === receipt?.fromWarehouseId);
  const destination = warehouses?.find(
    ({ id }) => id === receipt?.toWarehouseId
  );
  const title = React.useRef<HTMLHeadingElement>(null);
  const rejectedWarehouseId =
    error instanceof InactiveWarehouseDestinationError
      ? variables?.toWarehouseId
      : undefined;
  const router = useRouter();

  React.useLayoutEffect(() => {
    if (receipt) title.current?.focus();
  }, [receipt]);

  const form = useTransferStockForm({
    defaultValues: {
      productId: stock?.productId ?? "",
      variantId: stock?.variantId ?? "",
      fromWarehouseId: stock?.warehouseId ?? "",
      toWarehouseId: "",
      quantity: 0,
    },
    onSubmit: async (values: TransferStockSchema) => {
      try {
        const movementId = await mutateAsync(values);
        const { quantity, fromWarehouseId, toWarehouseId } = values;
        setReceipt({ movementId, quantity, fromWarehouseId, toWarehouseId });
      } catch {
        return;
      }
      form.reset();
      router.refresh();
    },
  });

  return (
    <Sheet
      {...props}
      onOpenChange={(open) => {
        if (!open) {
          if (isPending) return;
          form.reset();
          reset();
          setReceipt(undefined);
        }
        props.onOpenChange?.(open);
      }}
    >
      <SheetContent className="gap-6 data-[side=right]:w-full data-[side=right]:sm:max-w-md">
        <SheetHeader className="text-left">
          <SheetTitle ref={title} tabIndex={-1}>
            {receipt ? "Transferencia registrada" : "Transferir stock"}
          </SheetTitle>
          <SheetDescription>
            {receipt
              ? `${quantities.format(receipt.quantity)} ${receipt.quantity === 1 ? "unidad transferida" : "unidades transferidas"}.`
              : "Consulta el saldo de origen antes de mover unidades."}
          </SheetDescription>
        </SheetHeader>
        {receipt ? (
          <>
            {origin && destination && (
              <dl className="mx-4 grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 border-y py-3 text-sm">
                <dt className="text-muted-foreground">Origen</dt>
                <dd className="min-w-0 font-medium wrap-anywhere">
                  {origin.name}
                </dd>
                <dt className="text-muted-foreground">Destino</dt>
                <dd className="min-w-0 font-medium wrap-anywhere">
                  {destination.name}
                </dd>
              </dl>
            )}
            <SheetFooter className="mt-0 pt-0">
              {receipt.movementId && canReadMovements && (
                <SheetClose asChild>
                  <Button asChild>
                    <Link
                      href={`${Routes.movements.path}/${receipt.movementId}`}
                    >
                      Ver movimiento
                    </Link>
                  </Button>
                </SheetClose>
              )}
              <SheetClose asChild>
                <Button
                  type="button"
                  variant={
                    receipt.movementId && canReadMovements
                      ? "outline"
                      : "default"
                  }
                >
                  Cerrar
                </Button>
              </SheetClose>
            </SheetFooter>
          </>
        ) : (
          <TransferStockForm
            form={form}
            isPending={isPending}
            onResetError={reset}
            rejectedWarehouseId={rejectedWarehouseId}
          >
            {(canSubmit) => (
              <>
                <FieldError className="wrap-anywhere">
                  {rejectedWarehouseId ? undefined : error?.message}
                </FieldError>
                {error instanceof TransferResultUnavailableError &&
                  variables &&
                  canReadMovements && (
                    <Link
                      href={{
                        pathname: Routes.movements.path,
                        query: {
                          type: MovementType.TRANSFER,
                          warehouseOriginId: variables.fromWarehouseId,
                          warehouseDestinationId: variables.toWarehouseId,
                        },
                      }}
                      target="_blank"
                      rel="noopener"
                      prefetch={false}
                      className="w-fit rounded-sm text-sm text-primary underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary"
                      aria-label="Consultar transferencias en otra pestaña"
                    >
                      Consultar transferencias
                    </Link>
                  )}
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
