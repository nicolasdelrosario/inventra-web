import { and, eq } from "drizzle-orm";

import { TagEntityType } from "@/core/constants";
import { db } from "@/server/db";
import { taggings } from "@/server/db/schema";

export abstract class TaggingsService {
  static async replaceTags(params: {
    companyId: string;
    entityId: string;
    entityType: TagEntityType;
    tagIds: string[];
  }) {
    const { companyId, entityId, entityType, tagIds } = params;

    await db.transaction(async (tx) => {
      await tx
        .delete(taggings)
        .where(
          and(
            eq(taggings.companyId, companyId),
            eq(taggings.entityId, entityId),
            eq(taggings.entityType, entityType)
          )
        );

      if (tagIds.length === 0) return;

      await tx.insert(taggings).values(
        tagIds.map((tagId) => ({
          companyId,
          entityId,
          entityType,
          tagId,
        }))
      );
    });
  }
}
