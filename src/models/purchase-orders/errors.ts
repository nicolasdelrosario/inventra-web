import { ConflictError } from "@/core/errors";

export class PurchaseOrderDraftConflictError extends ConflictError {
  static readonly code = "PURCHASE_ORDER_DRAFT_CHANGED";
  static readonly description = "La orden cambió desde que abriste esta versión.";

  constructor() {
    super(PurchaseOrderDraftConflictError.description);
  }
}
