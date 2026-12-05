import { ConflictError } from "@/core/errors";

export class ProductOptionRevisionConflictError extends ConflictError {
  static readonly code = "PRODUCT_OPTION_REVISION_CONFLICT";

  constructor() {
    super("La opción cambió desde que abriste la edición.", ProductOptionRevisionConflictError.code);
  }
}
