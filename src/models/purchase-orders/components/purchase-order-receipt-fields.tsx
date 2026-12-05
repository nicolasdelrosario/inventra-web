import Link from "next/link";
import { useRef } from "react";

import IfAllowed from "@/components/common/if-allowed";
import { Button } from "@/components/ui/button";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Routes } from "@/core/routes";
import { Permission } from "@/lib/rbac/permissions";
import { cn } from "@/lib/utils";
import { formatLotExpiration } from "@/models/lots/calendar";
import {
  CreateLotSheet,
  type LotPosition,
} from "@/models/lots/components/create-lot-sheet";
import type { PurchaseOrdersService } from "@/models/purchase-orders/mvc/service";

export type ReceiptAllocation = {
  id: string;
  quantity: string;
  lotId: string;
  lotName?: string;
};

export type ReceiptLotOption = Awaited<ReturnType<typeof PurchaseOrdersService.getLotsForOrder>>[number];

type Props = {
  item: {
    id: string;
    productName: string;
    variantName: string | null;
    productHasLots: boolean;
  };
  remaining: number;
  allocated: number;
  allocations: ReceiptAllocation[];
  availableLots: ReceiptLotOption[];
  unavailableReason: string | null;
  canReadLots: boolean;
  lotPosition?: LotPosition;
  disabled: boolean;
  onChange: (allocations: ReceiptAllocation[]) => void;
};

export function PurchaseOrderReceiptFields({
  item,
  remaining,
  allocated,
  allocations,
  availableLots,
  unavailableReason,
  canReadLots,
  lotPosition,
  disabled,
  onChange,
}: Props) {
  const allocationToFocus = useRef<string | null>(null);
  const labelId = `receipt-item-${item.id}`;
  const limitId = `receipt-limit-${item.id}`;
  const correction = unavailableReason && allocated > 0
    ? `${unavailableReason} Deja la cantidad en cero para continuar con las demás partidas.`
    : allocated > remaining
      ? "Reduce el total para que no supere la cantidad pendiente."
      : null;
  const showLotPicker = item.productHasLots && !unavailableReason;
  const chosenLots = new Set(allocations.map(({ lotId }) => lotId));
  const hasSeveralRows = allocations.length > 1;
  const viewLots = canReadLots && availableLots.length === 0 && (
    <Link
      href={Routes.batches.path}
      target="_blank"
      rel="noopener"
      className="mt-2 inline-block underline underline-offset-4"
    >
      Ver lotes en otra pestaña
    </Link>
  );

  function updateAllocation(
    id: string,
    values: Partial<Omit<ReceiptAllocation, "id">>
  ) {
    onChange(
      allocations.map((row) => (row.id === id ? { ...row, ...values } : row))
    );
  }

  function addAllocation() {
    const id = crypto.randomUUID();
    allocationToFocus.current = id;
    onChange([...allocations, { id, lotId: "", quantity: "" }]);
  }

  function removeAllocation(index: number) {
    const next = allocations[index + 1] ?? allocations[index - 1];
    allocationToFocus.current = next?.id ?? null;
    onChange(allocations.filter((_, rowIndex) => rowIndex !== index));
  }

  return (
    <div
      role="group"
      aria-labelledby={labelId}
      className="@container/receipt-line min-w-0 border-b pb-3"
    >
      <div className="grid min-w-0 items-start gap-3 @3xl/receipt-line:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
        <div className="min-w-0 text-sm wrap-anywhere">
          <p id={labelId} className="font-medium">
            {item.productName}
            {item.variantName ? ` · ${item.variantName}` : ""}
          </p>
          <p className="mt-1 text-muted-foreground tabular-nums">
            {remaining}{" "}
            {remaining === 1 ? "unidad pendiente" : "unidades pendientes"}
          </p>
          {hasSeveralRows && (
            <p className="mt-1 text-muted-foreground tabular-nums">
              {allocated}{" "}
              {allocated === 1 ? "unidad indicada" : "unidades indicadas"}
            </p>
          )}
          {item.productHasLots && lotPosition && (
            <IfAllowed permission={Permission.CREATE_BATCH} fallback={viewLots}>
              <div className="mt-2">
                <CreateLotSheet position={lotPosition} disabled={disabled} />
              </div>
            </IfAllowed>
          )}
        </div>
        {unavailableReason && !allocations.length ? (
          <FieldDescription>{unavailableReason}</FieldDescription>
        ) : (
          <div className="@container/receipt-fields grid min-w-0 gap-3">
            {unavailableReason && !correction && (
              <FieldDescription>{unavailableReason}</FieldDescription>
            )}
            {allocations.map((row, index) => {
              const selectedLot = availableLots.find(({ id }) => id === row.lotId);
              const unavailableLot = Boolean(item.productHasLots && row.lotId && !selectedLot);
              const unavailableLabel = row.lotName ? `${row.lotName} · No disponible` : "Lote no disponible";
              const expiration = selectedLot ? formatLotExpiration(selectedLot) : "";
              const expirationId = `receipt-expiration-${row.id}`;
              const lotErrorId = `receipt-lot-error-${row.id}`;
              const lotDescriptionId = unavailableLot ? lotErrorId : expiration ? expirationId : null;
              return (
                <div
                  key={row.id}
                  className="grid min-w-0 items-end gap-3 not-first:border-t not-first:pt-3 @sm/receipt-fields:grid-cols-[minmax(0,8rem)_minmax(0,1fr)_auto]"
                >
                  <Field>
                    <FieldLabel htmlFor={`receipt-quantity-${row.id}`}>
                      Cantidad recibida
                      {hasSeveralRows && (
                        <span className="sr-only">{` del lote ${index + 1}`}</span>
                      )}
                    </FieldLabel>
                    <Input
                      ref={(input) => {
                        if (input && allocationToFocus.current === row.id) {
                          input.focus();
                          allocationToFocus.current = null;
                        }
                      }}
                      id={`receipt-quantity-${row.id}`}
                      aria-describedby={
                        correction ? `${labelId} ${limitId}` : labelId
                      }
                      aria-invalid={Boolean(correction) || undefined}
                      type="number"
                      min="0"
                      max={remaining}
                      step="1"
                      disabled={disabled}
                      value={row.quantity}
                      placeholder="0"
                      onChange={(event) =>
                        updateAllocation(row.id, {
                          quantity: event.currentTarget.value,
                        })
                      }
                    />
                  </Field>
                  {showLotPicker && (
                    <Field className="min-w-0" data-invalid={unavailableLot}>
                      <FieldLabel htmlFor={`receipt-lot-${row.id}`}>
                        Lote
                        {hasSeveralRows && (
                          <span className="sr-only">{` ${index + 1}`}</span>
                        )}
                      </FieldLabel>
                      <Select
                        value={row.lotId}
                        disabled={disabled}
                        onValueChange={(lotId) => updateAllocation(row.id, {
                          lotId,
                          lotName: availableLots.find(({ id }) => id === lotId)?.lotNumber,
                        })}
                      >
                        <SelectTrigger
                          id={`receipt-lot-${row.id}`}
                          aria-describedby={lotDescriptionId ? `${labelId} ${lotDescriptionId}` : labelId}
                          aria-invalid={unavailableLot || undefined}
                          className={cn("w-full min-w-0", unavailableLot &&
                            "whitespace-normal data-[size=default]:h-auto *:data-[slot=select-value]:line-clamp-none")}
                        >
                          <SelectValue placeholder="Seleccionar lote">
                            {selectedLot ? <span className="truncate">{selectedLot.lotNumber}</span> :
                              unavailableLot ? <span className="text-left wrap-anywhere">{unavailableLabel}</span> : undefined}
                          </SelectValue>
                        </SelectTrigger>
                        <SelectContent position="popper" align="start" className="max-w-[calc(100vw-2rem)]">
                          {availableLots
                            .filter(
                              (lot) =>
                                lot.id === row.lotId || !chosenLots.has(lot.id)
                            )
                            .map((lot) => (
                              <SelectItem key={lot.id} value={lot.id} className="whitespace-normal wrap-anywhere">
                                {[lot.lotNumber, formatLotExpiration(lot)].filter(Boolean).join(" · ")}
                              </SelectItem>
                            ))}
                        </SelectContent>
                      </Select>
                      {unavailableLot && (
                        <FieldError id={lotErrorId}>Elige otro lote o deja la cantidad en cero.</FieldError>
                      )}
                    </Field>
                  )}
                  {!showLotPicker && unavailableLot && (
                    <FieldDescription className="wrap-anywhere">{unavailableLabel}</FieldDescription>
                  )}
                  {expiration && (
                    <FieldDescription
                      id={expirationId}
                      className={cn("-mt-1 @sm/receipt-fields:col-start-2 @sm/receipt-fields:row-start-2", selectedLot?.isExpired && "text-destructive")}
                    >
                      {expiration}
                    </FieldDescription>
                  )}
                  {hasSeveralRows && (
                    <Button
                      type="button"
                      variant="ghost"
                      className="justify-self-start @sm/receipt-fields:col-start-3 @sm/receipt-fields:row-start-1"
                      disabled={disabled}
                      aria-label={`Quitar lote ${index + 1}`}
                      onClick={() => removeAllocation(index)}
                    >
                      Quitar
                    </Button>
                  )}
                </div>
              );
            })}
            <FieldError id={limitId}>{correction}</FieldError>
            {showLotPicker && availableLots.length > 1 && remaining > 1 && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="justify-self-start"
                disabled={
                  disabled || allocations.length >= availableLots.length
                }
                onClick={addAllocation}
              >
                Añadir otro lote
              </Button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
