export const MAX_GENERATED_VARIANTS = 100;

type OptionValue = { id: string; value: string };

type VariantPreview = {
  variants: { key: string; name: string; sku: string; optionValueIds: string[] }[];
  existingCount: number;
  exceedsLimit: boolean;
  needsValues: boolean;
  omittedEmptyValues: boolean;
};

export function variantCombinationKey(optionValueIds: readonly string[]) {
  return optionValueIds.map((id) => id.toLowerCase()).sort().join(",");
}

export function buildVariantPreview(
  options: { values: OptionValue[] }[],
  baseSku: string,
  existing: readonly (readonly string[])[] = []
): VariantPreview {
  let omittedEmptyValues = false;
  const groups = options.map(({ values }) => {
    const usable = values.filter(({ value }) => Boolean(value.trim()));
    if (usable.length < values.length) omittedEmptyValues = true;
    return usable;
  });
  const needsValues = groups.some((values) => values.length === 0);
  const preview: VariantPreview = { variants: [], existingCount: 0, exceedsLimit: false, needsValues, omittedEmptyValues };
  if (!groups.length || needsValues) return preview;

  const groupByValue = new Map<string, number>();
  groups.forEach((values, group) => values.forEach(({ id }) => groupByValue.set(id.toLowerCase(), group)));
  const covered = new Set<string>();
  for (const ids of existing) {
    if (ids.length !== groups.length) continue;
    const selectedGroups = new Set(ids.map((id) => groupByValue.get(id.toLowerCase())));
    if (selectedGroups.size === groups.length && !selectedGroups.has(undefined)) covered.add(variantCombinationKey(ids));
  }
  preview.existingCount = covered.size;

  let count = 1;
  for (const values of groups) {
    count *= values.length;
    if (count > covered.size + MAX_GENERATED_VARIANTS) return { ...preview, exceedsLimit: true };
  }
  if (count === covered.size) return preview;

  for (let row = 0; row < count; row++) {
    let position = row;
    const combination = Array<OptionValue>(groups.length);
    for (let group = groups.length - 1; group >= 0; group--) {
      const values = groups[group]!;
      combination[group] = values[position % values.length]!;
      position = Math.floor(position / values.length);
    }
    const optionValueIds = combination.map(({ id }) => id);
    const key = variantCombinationKey(optionValueIds);
    if (covered.has(key)) continue;
    preview.variants.push({
      key,
      name: combination.map(({ value }) => value).join(" / "),
      sku: `${baseSku}-${combination.map(({ value }) => value.toUpperCase().replace(/\s+/g, "-")).join("-")}`,
      optionValueIds,
    });
  }
  return preview;
}
