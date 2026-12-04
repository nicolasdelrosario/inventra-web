import { ConflictError } from "@/core/errors";

export const inactiveWarehouseDestinationMessage =
  "El almacén destino está inactivo. Elige un almacén activo.";

export class InactiveWarehouseDestinationError extends ConflictError {
  static readonly code = "INACTIVE_WAREHOUSE_DESTINATION";

  constructor() {
    super(inactiveWarehouseDestinationMessage, InactiveWarehouseDestinationError.code);
  }
}

export function getInactiveWarehouseDestinationError(error: unknown) {
  if (typeof error !== "object" || !error || !("value" in error)) return;
  const detail = error.value;
  if (typeof detail === "object" && detail && "code" in detail &&
    detail.code === InactiveWarehouseDestinationError.code) {
    return new InactiveWarehouseDestinationError();
  }
}
