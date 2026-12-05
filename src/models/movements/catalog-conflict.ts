import z from "zod";

import { MovementReason, MovementType } from "@/core/constants";
import { ConflictError } from "@/core/errors";

export const inactiveMovementCatalogCode = "INACTIVE_MOVEMENT_CATALOG";
export const unavailableMovementCatalogCode = "UNAVAILABLE_MOVEMENT_CATALOG";

const affectedProduct = z.object({
  code: z.enum([inactiveMovementCatalogCode, unavailableMovementCatalogCode]),
  productId: z.uuid(),
});
export const movementCatalogConflictSchema = z.discriminatedUnion("field", [
  affectedProduct.extend({ field: z.literal("productId") }),
  affectedProduct.extend({ field: z.literal("variantId"), variantId: z.uuid() }),
]);
type CatalogSelection = z.infer<typeof movementCatalogConflictSchema>;

const messages = {
  [inactiveMovementCatalogCode]: {
    productId: "Elige un producto activo para esta entrada.",
    variantId: "Elige una variante activa para esta entrada.",
  },
  [unavailableMovementCatalogCode]: {
    productId: "El producto ya no está disponible. Elige otro producto.",
    variantId: "La variante ya no está disponible. Elige otra referencia.",
  },
};

export function requiresActiveMovementCatalog(type: MovementType, reason: MovementReason) {
  return type === MovementType.ENTRY && reason !== MovementReason.ADJUSTMENT;
}

export function matchesMovementCatalogSelection(
  item: { productId: string; variantId: string },
  selection: CatalogSelection
) {
  return item.productId.toLowerCase() === selection.productId &&
    (selection.field === "productId" || item.variantId.toLowerCase() === selection.variantId);
}

export class MovementCatalogConflictError extends ConflictError {
  constructor(readonly selection: CatalogSelection) {
    super(messages[selection.code][selection.field], selection.code);
  }
}
