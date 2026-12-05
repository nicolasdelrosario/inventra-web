import { ConflictError } from "@/core/errors";

export class StockBalanceConflictError extends ConflictError {
  static readonly code = "STOCK_BALANCE_CHANGED";

  constructor() {
    super(
      "El saldo cambió. Revisa las cantidades actuales antes de ajustar.",
      StockBalanceConflictError.code
    );
  }
}

export function getStockBalanceConflictError(error: unknown) {
  if (typeof error !== "object" || !error || !("value" in error)) return;
  const detail = error.value;
  if (
    typeof detail === "object" &&
    detail &&
    "code" in detail &&
    detail.code === StockBalanceConflictError.code
  ) {
    return new StockBalanceConflictError();
  }
}
