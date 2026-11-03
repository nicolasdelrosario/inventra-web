import * as z from "zod";

import {
  customFieldDefinitionSchema,
  customFieldTypeSchema,
  customFieldValueSchemas,
} from "@/models/custom-fields/validation";

export { customFieldDefinitionSchema };

const customValueSchema = z.union([
  customFieldValueSchemas.text,
  customFieldValueSchemas.number,
  customFieldValueSchemas.date,
  customFieldValueSchemas.boolean,
  z.null(),
]).optional();

export const productCustomFieldValuesSchema = z.record(z.uuid(), customValueSchema).optional();
export const customFieldIdSchema = z.object({ id: z.uuid() });
export const updateCustomFieldDefinitionSchema = z.object({
  name: z.string().trim().min(1).max(100),
  type: customFieldTypeSchema,
}).strict();
