import { ConflictError } from "@/core/errors";

export class ProductVariantCombinationConflictError extends ConflictError {
  static readonly code = "PRODUCT_VARIANT_COMBINATION_CONFLICT";

  constructor(message = "Una o más combinaciones ya tienen una variante. Actualiza la lista de pendientes.") {
    super(message, ProductVariantCombinationConflictError.code);
  }
}
