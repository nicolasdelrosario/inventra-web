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
    const itemId = item.purchaseOrderItemId.toLowerCase();
    quantities.set(
      itemId,
      (quantities.get(itemId) ?? 0) + item.quantity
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
      item.purchaseOrderItemId.toLowerCase(),
      item.quantity,
      item.lotId?.toLowerCase() ?? null,
    ]);
  const savedKeys = saved.map(key).sort();
  const requestedKeys = requested.map(key).sort();
  return savedKeys.every((item, index) => item === requestedKeys[index]);
}
