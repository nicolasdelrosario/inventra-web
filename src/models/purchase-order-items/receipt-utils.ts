type ReceiptItem = {
  purchaseOrderItemId: string;
  quantity: number;
  lotId: string | null;
};

export function getReceiptQuantitiesByItem(
  items: readonly Pick<ReceiptItem, "purchaseOrderItemId" | "quantity">[]
) {
  const quantities = new Map<string, number>();
  for (const item of items) {
    quantities.set(
      item.purchaseOrderItemId,
      (quantities.get(item.purchaseOrderItemId) ?? 0) + item.quantity
    );
  }
  return quantities;
}

export function sameReceiptItems(
  saved: readonly ReceiptItem[],
  requested: readonly ReceiptItem[]
) {
  if (saved.length !== requested.length) return false;
  const key = (item: ReceiptItem) =>
    JSON.stringify([
      item.purchaseOrderItemId,
      item.quantity,
      item.lotId ?? null,
    ]);
  const savedKeys = saved.map(key).sort();
  const requestedKeys = requested.map(key).sort();
  return savedKeys.every((item, index) => item === requestedKeys[index]);
}
