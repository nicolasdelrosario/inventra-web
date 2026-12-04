/** Returns the exact cents assigned to a movement from a known weighted-average balance. */
export function getMovementCostCents(
  quantity: number,
  balanceQuantity: number,
  balanceValueCents: bigint
) {
  if (quantity <= 0 || quantity > balanceQuantity || balanceQuantity < 0) {
    throw new Error("Cantidad de salida inválida");
  }
  if (balanceValueCents < 0) throw new Error("Valor de inventario inválido");
  if (quantity === balanceQuantity) return balanceValueCents;
  const numerator = balanceValueCents * BigInt(quantity);
  return (numerator + BigInt(Math.floor(balanceQuantity / 2))) / BigInt(balanceQuantity);
}

export function getWeightedAverageUnitCostCents(
  quantity: number,
  balanceValueCents: bigint
) {
  if (quantity <= 0) return 0;
  return Number((balanceValueCents + BigInt(Math.floor(quantity / 2))) / BigInt(quantity));
}

export function hasUnknownPositiveValue(quantity: number, balanceValueCents: bigint) {
  return quantity > 0 && balanceValueCents === BigInt(0);
}
