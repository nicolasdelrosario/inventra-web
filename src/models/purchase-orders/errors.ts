import { ConflictError } from "@/core/errors";

export class PurchaseOrderCreationUnconfirmedError extends Error {
  constructor(message = "No se pudo confirmar el guardado. Reintenta el mismo borrador.") {
    super(message);
  }
}

export class PurchaseOrderTransitionUnconfirmedError extends Error {}

export class PurchaseOrderDraftConflictError extends ConflictError {
  static readonly code = "PURCHASE_ORDER_DRAFT_CHANGED";
  static readonly description = "La orden cambió desde que abriste esta versión.";

  constructor() {
    super(PurchaseOrderDraftConflictError.description);
  }
}

export class PurchaseReceiptKeyConflictError extends ConflictError {
  constructor() {
    super(
      "La clave de idempotencia ya fue usada con otro contenido",
      "PURCHASE_RECEIPT_KEY_REUSED"
    );
  }
}
