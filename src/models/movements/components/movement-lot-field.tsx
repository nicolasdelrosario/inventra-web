import Link from "next/link";
import { useRef } from "react";
import type { inferData, QueryHookResult } from "react-query-kit";

import IfAllowed from "@/components/common/if-allowed";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@/components/ui/field";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Routes } from "@/core/routes";
import { Permission } from "@/lib/rbac/permissions";
import { formatLotExpiration } from "@/models/lots/calendar";
import {
  CreateLotSheet,
  type LotPosition,
} from "@/models/lots/components/create-lot-sheet";
import type { MovementForm } from "@/models/movements/forms";
import type { useMovementLotOptions } from "@/models/movements/queries";

type Props = {
  form: MovementForm;
  index: number;
  entry: boolean;
  hasLocation: boolean;
  hasLots: boolean;
  lotPosition?: LotPosition;
  options: QueryHookResult<inferData<typeof useMovementLotOptions>, Error>;
};
const automaticLot = "automatic";

export function MovementLotField({
  form,
  index,
  entry,
  hasLocation,
  hasLots,
  lotPosition,
  options,
}: Props) {
  const { data: lots, isPending, isFetching, isError, refetch } = options;
  const lotField = useRef<HTMLDivElement>(null);
  const loadingLots = hasLocation && (isPending || isFetching);
  const lotQueryFailed = hasLocation && isError && !isFetching;

  return (
    <form.Field
      name={`items[${index}].lotId`}
      validators={{
        onSubmit: ({ value }) => {
          if (!hasLots || !hasLocation || (!entry && !value)) return;
          if (!value) return { message: "Selecciona el lote de entrada." };
          if (loadingLots || lotQueryFailed)
            return { message: "Espera a que se confirme la lista de lotes." };
          if (!lots?.some((lot) => lot.id === value))
            return { message: "Selecciona un lote de la posición actual." };
        },
      }}
    >
      {(field) => {
        if (!hasLots) return null;
        const chosenLot = lots?.find((lot) => lot.id === field.state.value);
        const expiration = chosenLot ? formatLotExpiration(chosenLot) : "";
        const value = field.state.value ?? (entry ? "" : automaticLot);
        const unavailable = Boolean(hasLocation && field.state.value && !chosenLot && !loadingLots && !lotQueryFailed);
        const invalid = !field.state.meta.isValid || unavailable;
        const labelId = `${field.name}-label`;
        const descriptionId = `${field.name}-help`;
        const errorId = `${field.name}-error`;
        return (
          <Field ref={lotField} tabIndex={-1} aria-labelledby={labelId} data-invalid={invalid}>
            <FieldLabel id={labelId} htmlFor={field.name}>Lote</FieldLabel>
            <Select
              value={value}
              disabled={
                !hasLocation || loadingLots || lotQueryFailed ||
                (!lots?.length && (entry || !field.state.value))
              }
              onValueChange={(lotId) => {
                if (!entry && lotId === automaticLot) field.handleChange(null);
                else if (lots?.some((lot) => lot.id === lotId))
                  field.handleChange(lotId);
              }}
            >
              <SelectTrigger
                id={field.name}
                className="w-full min-w-0"
                aria-describedby={
                  invalid ? `${descriptionId} ${errorId}` : descriptionId
                }
                aria-invalid={invalid}
              >
                <SelectValue placeholder="Seleccionar lote">
                  {chosenLot ? (
                    <span className="truncate">
                      {chosenLot.lotNumber}
                      {!entry && !loadingLots && !lotQueryFailed && ` · ${chosenLot.currentQuantity} en lote`}
                    </span>
                  ) : unavailable ? "Lote no disponible" : undefined}
                </SelectValue>
              </SelectTrigger>
              <SelectContent position="popper" align="start" className="max-w-[calc(100vw-2rem)]">
                {!entry && (
                  <SelectItem value={automaticLot}>
                    Asignación automática
                  </SelectItem>
                )}
                {lots?.map((lot) => (
                  <SelectItem key={lot.id} value={lot.id} className="whitespace-normal wrap-anywhere">
                    {[lot.lotNumber, formatLotExpiration(lot), !entry && `${lot.currentQuantity} en lote`]
                      .filter(Boolean).join(" · ")}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <FieldDescription id={descriptionId} className="empty:hidden">
              {expiration && !loadingLots && !lotQueryFailed && (
                <span className={chosenLot?.isExpired ? "text-destructive" : undefined}>{expiration}</span>
              )}
              {!hasLocation &&
                "Selecciona un almacén y una variante para consultar lotes."}
              {loadingLots && (
                <span role="status">Cargando lotes…</span>
              )}
              {lotQueryFailed && (
                <span role="alert">
                  No se pudieron cargar los lotes.{" "}
                  <button
                    type="button"
                    className="underline underline-offset-4"
                    onClick={() => {
                      lotField.current?.focus();
                      void refetch();
                    }}
                  >
                    Reintentar
                  </button>
                </span>
              )}
              {!loadingLots && !lotQueryFailed && lots?.length === 0 &&
                (entry ? (
                  "Aún no hay lotes para esta variante en el almacén destino."
                ) : (
                  "No hay lotes con saldo en este almacén."
                ))}
              {!entry &&
                value === automaticLot &&
                !loadingLots && !lotQueryFailed &&
                Boolean(lots?.length) &&
                "Se usan primero los lotes vigentes próximos a vencer. Después, los lotes sin vencimiento por antigüedad."}
            </FieldDescription>
            {lotPosition && (
              <IfAllowed
                permission={Permission.CREATE_BATCH}
                fallback={lots?.length === 0 && (
                  <IfAllowed permission={Permission.READ_BATCH}>
                    <Link
                      href={Routes.batches.path}
                      target="_blank"
                      rel="noopener"
                      className="text-sm underline underline-offset-4"
                    >
                      Ver lotes en otra pestaña
                    </Link>
                  </IfAllowed>
                )}
              >
                <div className="flex">
                  <CreateLotSheet
                    key={`${lotPosition.productId}:${lotPosition.variantId}:${lotPosition.warehouseId}`}
                    position={lotPosition}
                  />
                </div>
              </IfAllowed>
            )}
            <FieldError id={errorId} errors={field.state.meta.errors}>
              {unavailable && "Elige otro lote para continuar."}
            </FieldError>
          </Field>
        );
      }}
    </form.Field>
  );
}
