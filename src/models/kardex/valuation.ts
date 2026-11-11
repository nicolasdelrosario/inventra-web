/** Returns the exact cents assigned to a movement from a known weighted-average balance. */
export function getMovementCostCents(
  quantity: number,
  balanceQuantity: number,
  balanceValueCents: number
) {
  if (quantity <= 0 || quantity > balanceQuantity || balanceQuantity < 0) {
    throw new Error("Cantidad de salida inválida");
  }
  if (balanceValueCents < 0) throw new Error("Valor de inventario inválido");
  if (quantity === balanceQuantity) return balanceValueCents;
  const numerator = BigInt(balanceValueCents) * BigInt(quantity);
  return Number((numerator + BigInt(Math.floor(balanceQuantity / 2))) / BigInt(balanceQuantity));
}

export function getWeightedAverageUnitCostCents(
  quantity: number,
  balanceValueCents: number
) {
  return quantity > 0 ? Math.round(balanceValueCents / quantity) : 0;
}

export function hasUnknownPositiveValue(quantity: number, balanceValueCents: number) {
  return quantity > 0 && balanceValueCents === 0;
}
