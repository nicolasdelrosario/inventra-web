import { ConflictError } from "@/core/errors";

export class ProductRevisionConflictError extends ConflictError {
  static readonly code = "PRODUCT_REVISION_CONFLICT";

  constructor() {
    super("El producto cambió desde que abriste la edición.", ProductRevisionConflictError.code);
  }
}
