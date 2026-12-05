"use client";

import { Button } from "@/components/ui/button";
import { FieldDescription, FieldError } from "@/components/ui/field";

type Props = {
  query: {
    data?: readonly unknown[] | null;
    isError: boolean;
    isFetching: boolean;
    refetch: () => Promise<unknown>;
  };
};

export function WarehouseOptionsFeedback({ query }: Props) {
  if (query.data?.length) return null;

  if (query.isError) {
    return (
      <div className="flex flex-wrap items-center gap-2">
        <FieldError>No se pudieron consultar los almacenes.</FieldError>
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={query.isFetching}
          onClick={() => void query.refetch()}
        >
          {query.isFetching ? "Consultando almacenes…" : "Reintentar consulta de almacenes"}
        </Button>
      </div>
    );
  }

  return (
    <FieldDescription role="status">
      {query.data ? "No hay almacenes registrados." : "Consultando almacenes…"}
    </FieldDescription>
  );
}
