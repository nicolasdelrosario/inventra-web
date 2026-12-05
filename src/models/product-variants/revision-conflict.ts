import { ConflictError } from "@/core/errors";

export class ProductVariantRevisionConflictError extends ConflictError {
  static readonly code = "PRODUCT_VARIANT_REVISION_CONFLICT";

  constructor() {
    super("La variante cambió desde que abriste la edición.", ProductVariantRevisionConflictError.code);
  }
}
