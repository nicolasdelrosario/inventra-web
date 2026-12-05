import { ConflictError } from "@/core/errors";
import {
  getInactiveWarehouseDestinationError,
  InactiveWarehouseDestinationError,
  inactiveWarehouseDestinationMessage,
} from "@/models/warehouses/destination-conflict";

type WarehouseRole = "origin" | "destination";

const unavailableCodes = {
  origin: "MOVEMENT_WAREHOUSE_ORIGIN_UNAVAILABLE",
  destination: "MOVEMENT_WAREHOUSE_DESTINATION_UNAVAILABLE",
};

const unavailableMessages = {
  origin: "El almacén origen ya no está disponible. Elige otro almacén.",
  destination: "El almacén destino ya no está disponible. Elige un almacén activo.",
};

export class MovementWarehouseUnavailableError extends ConflictError {
  constructor(readonly role: WarehouseRole) {
    super(unavailableMessages[role], unavailableCodes[role]);
  }
}

export function getMovementWarehouseConflict(error: unknown) {
  if (typeof error === "object" && error && "value" in error) {
    const detail = error.value;
    if (typeof detail === "object" && detail && "code" in detail) {
      if (detail.code === unavailableCodes.origin) return new MovementWarehouseUnavailableError("origin");
      if (detail.code === unavailableCodes.destination) return new MovementWarehouseUnavailableError("destination");
    }
  }
  return getInactiveWarehouseDestinationError(error);
}

export type WarehouseSelectionRejection = {
  role: WarehouseRole;
  warehouseId: string;
  kind: "unavailable" | "inactive";
};

export function getWarehouseSelectionRejection(error: unknown, originId?: string | null, destinationId?: string | null): WarehouseSelectionRejection | undefined {
  if (error instanceof MovementWarehouseUnavailableError) {
    const warehouseId = error.role === "origin" ? originId : destinationId;
    if (warehouseId) return { role: error.role, warehouseId, kind: "unavailable" };
  }
  if (error instanceof InactiveWarehouseDestinationError && destinationId) {
    return { role: "destination", warehouseId: destinationId, kind: "inactive" };
  }
}

export function getWarehouseSelectionIssue(
  role: WarehouseRole,
  id: string | null | undefined,
  warehouses?: readonly { id: string; isActive: boolean }[] | null,
  rejection?: WarehouseSelectionRejection,
) {
  if (!id) return;
  const warehouse = warehouses?.find(({ id: warehouseId }) => warehouseId === id);
  const rejected = rejection?.role === role && rejection.warehouseId === id ? rejection.kind : undefined;
  if (rejected === "unavailable" || (warehouses && !warehouse)) {
    return { kind: "unavailable" as const, message: unavailableMessages[role] };
  }
  if (role === "destination" && (rejected === "inactive" || warehouse?.isActive === false)) {
    return { kind: "inactive" as const, message: inactiveWarehouseDestinationMessage };
  }
}
