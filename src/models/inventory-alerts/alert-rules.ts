import type { InventoryAlertType } from "@/models/inventory-alerts/schemas";

const EXPIRY_WINDOW_DAYS = 30;
const DAY_MS = 24 * 60 * 60 * 1000;

export function isStockLow(quantity: number, minStock: number) {
  return quantity < minStock;
}

export function getLotAlertType(
  expirationDate: Date | null,
  now: Date
): Extract<InventoryAlertType, "lot_expired" | "lot_expiring"> | null {
  if (!expirationDate) return null;

  const today = Date.UTC(
    now.getUTCFullYear(),
    now.getUTCMonth(),
    now.getUTCDate()
  );
  const expirationDay = Date.UTC(
    expirationDate.getUTCFullYear(),
    expirationDate.getUTCMonth(),
    expirationDate.getUTCDate()
  );
  const daysUntilExpiry = Math.floor((expirationDay - today) / DAY_MS);

  if (daysUntilExpiry < 0) return "lot_expired";
  if (daysUntilExpiry <= EXPIRY_WINDOW_DAYS) return "lot_expiring";
  return null;
}
