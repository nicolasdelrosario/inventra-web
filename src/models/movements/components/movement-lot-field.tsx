import Link from "next/link";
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
  const { data: lots, isPending, isError, refetch } = options;

  return (
    <form.Field
      name={`items[${index}].lotId`}
      validators={{
        onSubmit: ({ value }) => {
          if (!hasLots || !hasLocation || (!entry && !value)) return;
          if (!value) return { message: "Selecciona el lote de entrada." };
          if (!lots?.some((lot) => lot.id === value))
            return { message: "Selecciona un lote de la posición actual." };
        },
      }}
    >
      {(field) => {
        if (!hasLots) return null;
        const chosenLot = lots?.find((lot) => lot.id === field.state.value);
        const expiration = chosenLot ? formatLotExpiration(chosenLot) : "";
        const value = chosenLot
          ? chosenLot.id
          : !entry && !field.state.value
            ? automaticLot
            : "";
        const descriptionId = `${field.name}-help`;
        const errorId = `${field.name}-error`;
        return (
          <Field data-invalid={!field.state.meta.isValid}>
            <FieldLabel htmlFor={field.name}>Lote</FieldLabel>
            <Select
              value={value}
              disabled={
                !hasLocation || (!lots?.length && (entry || !field.state.value))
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
                  field.state.meta.isValid
                    ? descriptionId
                    : `${descriptionId} ${errorId}`
                }
                aria-invalid={!field.state.meta.isValid}
              >
                <SelectValue placeholder="Seleccionar lote">
                  {chosenLot && (
                    <span className="truncate">
                      {chosenLot.lotNumber}{!entry && ` · ${chosenLot.currentQuantity} en lote`}
                    </span>
                  )}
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
              {expiration && (
                <span className={chosenLot?.isExpired ? "text-destructive" : undefined}>{expiration}</span>
              )}
              {!hasLocation &&
                "Selecciona un almacén y una variante para consultar lotes."}
              {hasLocation && isPending && (
                <span role="status">Cargando lotes…</span>
              )}
              {hasLocation && isError && (
                <span role="alert">
                  No se pudieron cargar los lotes.{" "}
                  <button
                    type="button"
                    className="underline underline-offset-4"
                    onClick={() => void refetch()}
                  >
                    Reintentar
                  </button>
                </span>
              )}
              {lots?.length === 0 &&
                (entry ? (
                  "Aún no hay lotes para esta variante en el almacén destino."
                ) : (
                  "No hay lotes con saldo en este almacén."
                ))}
              {!entry &&
                value === automaticLot &&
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
            <FieldError id={errorId} errors={field.state.meta.errors} />
          </Field>
        );
      }}
    </form.Field>
  );
}
