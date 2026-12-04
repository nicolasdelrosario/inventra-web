import Link from "next/link";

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
import { MovementType } from "@/core/constants";
import { Routes } from "@/core/routes";
import type { MovementForm } from "@/models/movements/forms";
import { useMovementLotOptions } from "@/models/movements/queries";
import type { MovementLotOptions } from "@/models/movements/schemas";

type Props = {
  form: MovementForm;
  index: number;
  location: MovementLotOptions;
};
const automaticLot = "automatic";

export function MovementLotField({ form, index, location }: Props) {
  const entry = location.type === MovementType.ENTRY;
  const hasLocation = Boolean(
    location.productId && location.variantId && location.warehouseId
  );
  const {
    data: lots,
    isPending,
    isError,
    refetch,
  } = useMovementLotOptions({
    variables: location,
    enabled: hasLocation,
  });

  return (
    <form.Field
      name={`items[${index}].lotId`}
      validators={{
        onSubmit: ({ value }) => {
          if (!hasLocation || (!entry && !value)) return;
          if (!value) return { message: "Selecciona el lote de entrada." };
          if (!lots?.some((lot) => lot.id === value))
            return { message: "Selecciona un lote de la posición actual." };
        },
      }}
    >
      {(field) => {
        const lotChosen = lots?.some((lot) => lot.id === field.state.value);
        const value = lotChosen
          ? (field.state.value ?? "")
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
                <SelectValue placeholder="Seleccionar lote" />
              </SelectTrigger>
              <SelectContent>
                {!entry && (
                  <SelectItem value={automaticLot}>
                    Asignación automática
                  </SelectItem>
                )}
                {lots?.map((lot) => (
                  <SelectItem key={lot.id} value={lot.id}>
                    {lot.lotNumber}
                    {lot.isExpired ? " · Vencido" : ""}
                    {entry ? "" : ` · ${lot.currentQuantity} en lote`}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <FieldDescription id={descriptionId} className="empty:hidden">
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
                  <>
                    Registra un lote para esta variante en el almacén destino.{" "}
                    <Link href={Routes.batches.path}>Ver lotes</Link>
                  </>
                ) : (
                  "No hay lotes con saldo en este almacén."
                ))}
              {!entry &&
                value === automaticLot &&
                Boolean(lots?.length) &&
                "Se usan primero los lotes vigentes próximos a vencer. Después, los lotes sin vencimiento por antigüedad."}
            </FieldDescription>
            <FieldError id={errorId} errors={field.state.meta.errors} />
          </Field>
        );
      }}
    </form.Field>
  );
}
