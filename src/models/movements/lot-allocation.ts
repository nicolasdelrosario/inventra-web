import { lotCalendarDay } from "@/models/lots/calendar";

export type LotCandidate = {
  id: string;
  currentQuantity: number;
  expirationDate: Date | null;
  createdAt: Date;
};

export function allocateLots(candidates: LotCandidate[], quantity: number) {
  const ordered = [...candidates].sort((a, b) => {
    if (a.expirationDate && b.expirationDate) {
      const expirationOrder = lotCalendarDay(a.expirationDate) - lotCalendarDay(b.expirationDate);
      if (expirationOrder) return expirationOrder;
    } else if (a.expirationDate) return -1;
    else if (b.expirationDate) return 1;
    return a.createdAt.getTime() - b.createdAt.getTime() || a.id.localeCompare(b.id);
  });
  const available = ordered.reduce((sum, lot) => sum + lot.currentQuantity, 0);
  if (available < quantity) return null;
  let remaining = quantity;
  return ordered.flatMap((lot) => {
    const assigned = Math.min(remaining, lot.currentQuantity);
    remaining -= assigned;
    return assigned > 0 ? [{ id: lot.id, quantity: assigned }] : [];
  });
}
