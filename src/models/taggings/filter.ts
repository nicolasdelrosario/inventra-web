import { and, type AnyColumn, eq, inArray, notInArray } from "drizzle-orm";

import { TagEntityType } from "@/core/constants";
import type { FilterItemSchema } from "@/lib/parsers";
import { db } from "@/server/db";
import { taggings } from "@/server/db/schema";

export function filterEntityTags(
  filter: FilterItemSchema,
  entityId: AnyColumn,
  entityType: TagEntityType,
  companyId: string
) {
  if (filter.id !== "tagIds" && filter.id !== "tagsIds") return undefined;
  if (
    !["inArray", "notInArray", "isEmpty", "isNotEmpty"].includes(
      filter.operator
    )
  ) {
    throw new Error("Operador de filtro de etiquetas no admitido");
  }
  const isSelection =
    filter.operator === "inArray" || filter.operator === "notInArray";
  if (isSelection && (!Array.isArray(filter.value) || !filter.value.length)) {
    throw new Error("El filtro de etiquetas requiere al menos una etiqueta");
  }
  const query = db
    .select({ id: taggings.entityId })
    .from(taggings)
    .where(
      and(
        eq(taggings.companyId, companyId),
        eq(taggings.entityType, entityType),
        isSelection
          ? inArray(taggings.tagId, filter.value as string[])
          : undefined
      )
    );
  return filter.operator === "notInArray" || filter.operator === "isEmpty"
    ? notInArray(entityId, query)
    : inArray(entityId, query);
}
