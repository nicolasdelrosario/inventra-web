export const MAX_GENERATED_VARIANTS = 100;

type OptionValue = { id: string; value: string };

export function buildVariantPreview(
  options: { values: OptionValue[] }[],
  baseSku: string
) {
  const groups = options
    .map(({ values }) => values)
    .filter((values) => values.length > 0);
  if (!groups.length) return { variants: [], exceedsLimit: false };

  let count = 1;
  for (const values of groups) {
    count *= values.length;
    if (count > MAX_GENERATED_VARIANTS) return { variants: [], exceedsLimit: true };
  }

  const combinations = groups.reduce<OptionValue[][]>(
    (previous, values) => previous.flatMap((combination) =>
      values.map((value) => [...combination, value])
    ),
    [[]]
  );

  return {
    exceedsLimit: false,
    variants: combinations.map((combination) => ({
      name: combination.map(({ value }) => value).join(" / "),
      sku: `${baseSku}-${combination.map(({ value }) => value.toUpperCase().replace(/\s+/g, "-")).join("-")}`,
      optionValueIds: combination.map(({ id }) => id),
    })),
  };
}
