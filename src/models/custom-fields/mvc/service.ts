import { and, eq, inArray } from "drizzle-orm";

import { ServiceError } from "@/core/errors";
import {
  canChangeCustomFieldType,
  canDeleteCustomField,
  validateCustomFieldValue,
} from "@/models/custom-fields/validation";
import { db } from "@/server/db";
import { productCustomFieldDefinitions, productCustomFieldValues } from "@/server/db/schema";

type FieldType = "text" | "number" | "date" | "boolean";
type ValueTx = Parameters<Parameters<typeof db.transaction>[0]>[0];

function throwCustomFieldConflict(error: unknown, message: string): never {
  let cause = error;
  while (typeof cause === "object" && cause !== null) {
    if ("code" in cause && cause.code === "23503") throw new ServiceError(message);
    cause = "cause" in cause ? cause.cause : null;
  }
  throw error;
}

export abstract class CustomFieldsService {
  static get(companyId: string) {
    return db.select().from(productCustomFieldDefinitions)
      .where(eq(productCustomFieldDefinitions.companyId, companyId));
  }

  static async create(input: { name: string; type: FieldType }, companyId: string) {
    const [field] = await db.insert(productCustomFieldDefinitions).values({
      name: input.name,
      fieldType: input.type,
      companyId,
    }).returning();
    if (!field) throw new ServiceError("Error al crear campo personalizado");
    return { ...field, type: field.fieldType };
  }

  static async update(id: string, input: { name: string; type: FieldType }, companyId: string) {
    return db.transaction(async (tx) => {
      const [current] = await tx.select().from(productCustomFieldDefinitions)
        .where(and(eq(productCustomFieldDefinitions.id, id), eq(productCustomFieldDefinitions.companyId, companyId)));
      if (!current) throw new ServiceError("Campo personalizado no encontrado");
      if (!canChangeCustomFieldType(current.fieldType as FieldType, input.type))
        throw new ServiceError("No se puede cambiar el tipo del campo");
      const [updated] = await tx.update(productCustomFieldDefinitions).set({ name: input.name })
        .where(and(eq(productCustomFieldDefinitions.id, id), eq(productCustomFieldDefinitions.companyId, companyId))).returning();
      return { ...updated!, type: updated!.fieldType };
    });
  }

  static async delete(id: string, companyId: string) {
    return db.transaction(async (tx) => {
      const [field] = await tx.select().from(productCustomFieldDefinitions)
        .where(and(eq(productCustomFieldDefinitions.id, id), eq(productCustomFieldDefinitions.companyId, companyId)));
      if (!field) throw new ServiceError("Campo personalizado no encontrado");
      const [value] = await tx.select({ id: productCustomFieldValues.id }).from(productCustomFieldValues)
        .where(and(eq(productCustomFieldValues.companyId, companyId), eq(productCustomFieldValues.definitionId, id))).limit(1);
      if (!canDeleteCustomField(Boolean(value))) throw new ServiceError("El campo tiene valores asociados");
      try {
        await tx.delete(productCustomFieldDefinitions).where(and(eq(productCustomFieldDefinitions.id, id), eq(productCustomFieldDefinitions.companyId, companyId)));
      } catch (error) {
        throwCustomFieldConflict(error, "El campo tiene valores asociados");
      }
    });
  }

  static async getProductValues(productId: string, companyId: string) {
    const rows = await db.select({ id: productCustomFieldValues.definitionId, type: productCustomFieldValues.fieldType, name: productCustomFieldDefinitions.name, text: productCustomFieldValues.textValue, number: productCustomFieldValues.numberValue, date: productCustomFieldValues.dateValue, boolean: productCustomFieldValues.booleanValue })
      .from(productCustomFieldValues).innerJoin(productCustomFieldDefinitions, and(eq(productCustomFieldValues.definitionId, productCustomFieldDefinitions.id), eq(productCustomFieldValues.companyId, productCustomFieldDefinitions.companyId))).where(and(eq(productCustomFieldValues.productId, productId), eq(productCustomFieldValues.companyId, companyId)));
    return rows.map((row) => ({ id: row.id, type: row.type, name: row.name, value: row.text ?? row.number ?? row.date ?? row.boolean }));
  }

  static async saveProductValues(tx: ValueTx, productId: string, companyId: string, values?: Record<string, unknown>) {
    if (!values) return;
    const ids = Object.keys(values);
    const definitions = ids.length ? await tx.select().from(productCustomFieldDefinitions)
      .where(and(eq(productCustomFieldDefinitions.companyId, companyId), inArray(productCustomFieldDefinitions.id, ids))) : [];
    if (definitions.length !== ids.length) throw new ServiceError("Campo personalizado no encontrado");
    for (const definition of definitions) {
      const value = values[definition.id];
      if (value === undefined) continue;
      if (value === null) {
        await tx.delete(productCustomFieldValues).where(and(eq(productCustomFieldValues.companyId, companyId), eq(productCustomFieldValues.productId, productId), eq(productCustomFieldValues.definitionId, definition.id)));
        continue;
      }
      const parsed = validateCustomFieldValue(definition.fieldType as FieldType, value);
      if (!parsed.success || parsed.data === undefined) throw new ServiceError(`Valor inválido para ${definition.name}`);
      const type = definition.fieldType as FieldType;
      const [existing] = await tx.select({ id: productCustomFieldValues.id }).from(productCustomFieldValues)
        .where(and(eq(productCustomFieldValues.companyId, companyId), eq(productCustomFieldValues.productId, productId), eq(productCustomFieldValues.definitionId, definition.id)));
      const typed = {
        companyId, productId, definitionId: definition.id, fieldType: type,
        textValue: type === "text" ? parsed.data as string : null,
        numberValue: type === "number" ? parsed.data as number : null,
        dateValue: type === "date" ? parsed.data as string : null,
        booleanValue: type === "boolean" ? parsed.data as boolean : null,
        updatedAt: new Date(),
      };
      try {
        if (existing) await tx.update(productCustomFieldValues).set(typed).where(eq(productCustomFieldValues.id, existing.id));
        else await tx.insert(productCustomFieldValues).values(typed);
      } catch (error) {
        throwCustomFieldConflict(error, "El campo personalizado cambió durante el guardado; vuelve a intentarlo");
      }
    }
  }
}
