import * as z from "zod";

export const customFieldTypeSchema = z.enum(["text", "number", "date", "boolean"]);

export const customFieldDefinitionSchema = z
  .object({
    name: z.string().trim().min(1).max(100),
    entity: z.literal("product"),
    type: customFieldTypeSchema,
  })
  .strict();

const dateValueSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine((value) => {
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(0);
  date.setUTCFullYear(year!, month! - 1, day!);
  date.setUTCHours(0, 0, 0, 0);
  return (
    year! > 0 &&
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month! - 1 &&
    date.getUTCDate() === day
  );
});

export const customFieldValueSchemas = {
  text: z.string(),
  number: z.number().finite(),
  date: dateValueSchema,
  boolean: z.boolean(),
} satisfies Record<z.infer<typeof customFieldTypeSchema>, z.ZodType>;

export function validateCustomFieldValue(
  type: z.infer<typeof customFieldTypeSchema>,
  value: unknown
) {
  return value === undefined
    ? { success: true as const, data: undefined }
    : customFieldValueSchemas[type].safeParse(value);
}

const customFieldErrorMessages = {
  text: "Ingresa un texto válido.",
  number: "Ingresa un número válido.",
  date: "Ingresa una fecha válida.",
  boolean: "Selecciona un valor válido.",
};

export function getProductCustomFieldErrors(
  definitions: readonly { id: string; fieldType: z.infer<typeof customFieldTypeSchema> }[],
  values: Record<string, unknown> | undefined
) {
  const errors: Record<string, string> = {};
  for (const { id, fieldType } of definitions) {
    const value = values?.[id];
    if (value !== null && !validateCustomFieldValue(fieldType, value).success) {
      errors[id] = customFieldErrorMessages[fieldType];
    }
  }
  return errors;
}

type ProductCustomFieldValues = Record<string, string | number | boolean | null | undefined>;

export function getChangedProductCustomFieldValues(
  draft: ProductCustomFieldValues | undefined,
  initial: ProductCustomFieldValues | undefined
) {
  return Object.fromEntries(Object.entries(draft ?? {}).filter(([id, value]) =>
    value !== undefined && value !== (initial?.[id] ?? null)
  ));
}

export function canChangeCustomFieldType(
  current: z.infer<typeof customFieldTypeSchema>,
  next: z.infer<typeof customFieldTypeSchema>
) {
  return current === next;
}

export function canDeleteCustomField(hasValues: boolean) {
  return !hasValues;
}
