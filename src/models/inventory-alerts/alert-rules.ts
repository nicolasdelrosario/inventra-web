import type { InventoryAlertType } from "@/models/inventory-alerts/schemas";
import { lotCalendarDay } from "@/models/lots/calendar";

const EXPIRY_WINDOW_DAYS = 30;

export function isStockLow(quantity: number, minStock: number) {
  return quantity < minStock;
}

export function getLotAlertType(
  expirationDate: Date | null,
  today: number
): Extract<InventoryAlertType, "lot_expired" | "lot_expiring"> | null {
  if (!expirationDate) return null;

  const daysUntilExpiry = lotCalendarDay(expirationDate) - today;

  if (daysUntilExpiry < 0) return "lot_expired";
  if (daysUntilExpiry <= EXPIRY_WINDOW_DAYS) return "lot_expiring";
  return null;
}
