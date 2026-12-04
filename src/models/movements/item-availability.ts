import type { CreateMovementSchema } from "@/models/movements/schemas";

type Item = CreateMovementSchema["items"][number];
type Balance = {
  quantity: number;
  reservedQuantity: number;
  transferableQuantity: number;
  hasLots: boolean;
};
type Lot = {
  id: string;
  currentQuantity: number;
  isExpired: boolean;
};

export function getMovementItemAvailability(
  items: readonly Item[],
  index: number,
  balance: Balance,
  lots?: readonly Lot[]
): number | undefined {
  const item = items[index];
  if (!item || (balance.hasLots && !lots)) return;

  const chosenLot = balance.hasLots && item.lotId
    ? lots?.find(({ id }) => id === item.lotId)
    : undefined;
  if (balance.hasLots && item.lotId && !chosenLot) return 0;

  const eligibleLotIds = new Set(
    lots?.filter((lot) => !lot.isExpired).map(({ id }) => id)
  );
  let remaining = balance.quantity - balance.reservedQuantity;
  let eligibleRemaining = balance.transferableQuantity;
  let lotRemaining = chosenLot?.currentQuantity ?? Infinity;

  for (const [otherIndex, other] of items.entries()) {
    if (
      otherIndex === index || other.productId !== item.productId ||
      other.variantId !== item.variantId || !Number.isInteger(other.quantity) ||
      other.quantity <= 0
    ) {
      continue;
    }

    remaining -= other.quantity;
    if (!other.lotId || eligibleLotIds.has(other.lotId)) {
      eligibleRemaining -= other.quantity;
    }
    if (chosenLot && other.lotId === chosenLot.id) {
      lotRemaining -= other.quantity;
    }
  }

  if (balance.hasLots && !chosenLot?.isExpired) {
    remaining = Math.min(remaining, eligibleRemaining);
  }
  return Math.max(0, Math.min(remaining, lotRemaining));
}
