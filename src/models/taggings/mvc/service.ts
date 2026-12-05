import { and, asc, eq, inArray, notInArray } from "drizzle-orm";

import { TagEntityType } from "@/core/constants";
import { ConflictError, ServiceError } from "@/core/errors";
import type { db } from "@/server/db";
import { taggings, tags } from "@/server/db/schema";

type Transaction = Parameters<Parameters<typeof db.transaction>[0]>[0];

export abstract class TaggingsService {
  static async replaceTags(tx: Transaction, params: {
    companyId: string;
    entityId: string;
    entityType: TagEntityType;
    tagIds: string[];
  }) {
    const { companyId, entityId, entityType, tagIds } = params;
    const ids = tagIds.map((id) => id.toLowerCase());
    const scope = and(
      eq(taggings.companyId, companyId),
      eq(taggings.entityId, entityId),
      eq(taggings.entityType, entityType)
    );
    if (!ids.length) {
      await tx.delete(taggings).where(scope);
      return;
    }

    const selected = await tx.select({ id: tags.id, isActive: tags.isActive }).from(tags)
      .where(and(eq(tags.companyId, companyId), inArray(tags.id, ids)))
      .orderBy(asc(tags.id))
      .for("share");
    if (selected.length !== ids.length) throw new ServiceError("Referencia no encontrada");

    const previous = await tx.select({ id: taggings.tagId }).from(taggings).where(scope);
    const assigned = new Set(previous.map(({ id }) => id));
    const added = selected.filter(({ id }) => !assigned.has(id));
    if (added.some(({ isActive }) => !isActive)) {
      throw new ConflictError("Una etiqueta elegida está inactiva. Quita esa selección o elige una etiqueta activa.");
    }
    await tx.delete(taggings).where(and(scope, notInArray(taggings.tagId, ids)));
    if (added.length) {
      await tx.insert(taggings).values(added.map(({ id }) => ({
        companyId,
        entityId,
        entityType,
        tagId: id,
      })));
    }
  }
}
