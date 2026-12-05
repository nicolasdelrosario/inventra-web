export const MAX_GENERATED_VARIANTS = 100;

type OptionValue = { id: string; value: string };

export function buildVariantPreview(
  options: { values: OptionValue[] }[],
  baseSku: string
) {
  let omittedEmptyValues = false;
  const groups = options.map(({ values }) => {
    const usable = values.filter(({ value }) => Boolean(value.trim()));
    if (usable.length < values.length) omittedEmptyValues = true;
    return usable;
  });
  const needsValues = groups.some((values) => values.length === 0);
  const preview = { variants: [], exceedsLimit: false, needsValues, omittedEmptyValues };
  if (!groups.length || needsValues) return preview;

  let count = 1;
  for (const values of groups) {
    count *= values.length;
    if (count > MAX_GENERATED_VARIANTS) return { ...preview, exceedsLimit: true };
  }

  const combinations = groups.reduce<OptionValue[][]>(
    (previous, values) => previous.flatMap((combination) =>
      values.map((value) => [...combination, value])
    ),
    [[]]
  );

  return {
    ...preview,
    variants: combinations.map((combination) => ({
      name: combination.map(({ value }) => value).join(" / "),
      sku: `${baseSku}-${combination.map(({ value }) => value.toUpperCase().replace(/\s+/g, "-")).join("-")}`,
      optionValueIds: combination.map(({ id }) => id),
    })),
  };
}
