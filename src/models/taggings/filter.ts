import { and, type AnyColumn, eq, inArray, notInArray, sql } from "drizzle-orm";

import { TagEntityType } from "@/core/constants";
import type { FilterItemSchema } from "@/lib/parsers";
import { isReferenceId } from "@/lib/reference-filters";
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
  const ids = Array.isArray(filter.value) ? filter.value : [];
  if (isSelection && (!ids.length || !ids.every(isReferenceId))) {
    return sql`false`;
  }
  const query = db
    .select({ id: taggings.entityId })
    .from(taggings)
    .where(
      and(
        eq(taggings.companyId, companyId),
        eq(taggings.entityType, entityType),
        isSelection
          ? inArray(taggings.tagId, ids)
          : undefined
      )
    );
  return filter.operator === "notInArray" || filter.operator === "isEmpty"
    ? notInArray(entityId, query)
    : inArray(entityId, query);
}
