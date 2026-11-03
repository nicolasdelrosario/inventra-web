import { and, asc, eq, lt, lte, sql } from "drizzle-orm";

import { env } from "@/env.mjs";
import { validateAttachmentFile } from "@/models/attachments/file-validation";
import { db } from "@/server/db";
import { attachmentObjectCleanupQueue, attachments } from "@/server/db/schema";
import { s3Storage } from "@/server/storage/s3";

export type AttachmentEntityType = "product" | "supplier" | "movement" | "purchaseOrder";
type AttachmentRow = typeof attachments.$inferSelect;
const ownerColumn = { product: "productId", supplier: "supplierId", movement: "movementId", purchaseOrder: "purchaseOrderId" } as const;
const ownerTable = { product: "products", supplier: "suppliers", movement: "movements", purchaseOrder: "purchase_orders" } as const;
const genericError = "Adjunto no disponible";
const maxCleanupGeneration = 2_147_483_647;

export class AttachmentStorageError extends Error {
  constructor() {
    super("Attachment storage unavailable");
  }
}

export class AttachmentValidationError extends Error {}
export class AttachmentNotFoundError extends Error {}

export class AttachmentsService {
  static async owner(entityType: AttachmentEntityType, entityId: string, companyId: string) {
    const table = ownerTable[entityType];
    const rows = await db.execute(sql`SELECT id FROM ${sql.identifier(table)} WHERE id = ${entityId} AND company_id = ${companyId} LIMIT 1`);
    return rows.rows.length > 0;
  }

  static async list(entityType: AttachmentEntityType, entityId: string, companyId: string) {
    const col = attachments[ownerColumn[entityType]];
    return db.select({ id: attachments.id, fileName: attachments.fileName, mimeType: attachments.mimeType, sizeBytes: attachments.sizeBytes, createdAt: attachments.createdAt })
      .from(attachments).where(and(eq(attachments.companyId, companyId), eq(col, entityId), eq(attachments.status, "ready"))).orderBy(asc(attachments.createdAt));
  }

  static async upload(input: { entityType: AttachmentEntityType; entityId: string; companyId: string; fileName: string; mimeType: string; bytes: Uint8Array }) {
    const validation = validateAttachmentFile(input.bytes, input.mimeType);
    if (!validation.valid) throw new AttachmentValidationError();
    if (!env.S3_BUCKET) throw new Error(genericError);
    const objectKey = `attachments/${crypto.randomUUID()}`;
    const fileName = input.fileName.replace(/[\\/\r\n\u0000-\u001f\u007f]/g, "_").trim().slice(0, 240) || "archivo";
    const col = ownerColumn[input.entityType];
    const [pending] = await db.transaction(async (tx) => {
      const target = await tx.execute(sql`SELECT id FROM ${sql.identifier(ownerTable[input.entityType])} WHERE id = ${input.entityId} AND company_id = ${input.companyId} FOR UPDATE`);
      if (!target.rows.length) throw new AttachmentNotFoundError();
      return tx.insert(attachments).values({ companyId: input.companyId, [col]: input.entityId, bucketName: env.S3_BUCKET!, objectKey, fileName, mimeType: validation.mimeType, sizeBytes: input.bytes.byteLength, status: "pending" }).returning({ id: attachments.id });
    });
    if (!pending) throw new Error(genericError);
    try {
      await s3Storage.upload(env.S3_BUCKET, objectKey, input.bytes, validation.mimeType);
      const [ready] = await db.update(attachments).set({ status: "ready" }).where(and(eq(attachments.id, pending.id), eq(attachments.status, "pending"))).returning({ id: attachments.id });
      if (!ready) throw new Error(genericError);
    } catch {
      try {
        await db.transaction(async (tx) => {
          await tx.insert(attachmentObjectCleanupQueue).values({ bucketName: env.S3_BUCKET!, objectKey }).onConflictDoNothing();
          await tx.delete(attachments).where(eq(attachments.id, pending.id));
        });
      } catch {
        // The pending row remains available to the stale-upload reconciler.
      }
      throw new AttachmentStorageError();
    }
  }

  static async download(id: string, companyId: string, canRead: (row: AttachmentRow) => boolean) {
    // Keep DELETE from removing the object while this bounded S3 read is in flight.
    return db.transaction(async (tx) => {
      const [row] = await tx.select().from(attachments).where(and(eq(attachments.id, id), eq(attachments.companyId, companyId), eq(attachments.status, "ready"))).for("update").limit(1);
      if (!row || !canRead(row)) return undefined;
      let bytes: Uint8Array;
      try {
        bytes = await s3Storage.get(row.bucketName, row.objectKey);
      } catch {
        throw new AttachmentStorageError();
      }
      return { row, bytes };
    });
  }

  static async remove(id: string, companyId: string, canDelete: (row: AttachmentRow) => boolean) {
    const removed = await db.transaction(async (tx) => {
      const [row] = await tx.select().from(attachments).where(and(eq(attachments.id, id), eq(attachments.companyId, companyId), eq(attachments.status, "ready"))).for("update").limit(1);
      if (!row || !canDelete(row)) return false;
      await tx.insert(attachmentObjectCleanupQueue).values({ bucketName: row.bucketName, objectKey: row.objectKey }).onConflictDoNothing();
      await tx.delete(attachments).where(eq(attachments.id, id));
      return true;
    });
    if (!removed) return false;
    await this.retryCleanup(1);
    return true;
  }

  static async retryCleanup(limit = 20) {
    const jobs = await db.transaction(async (tx) => {
      const staleBefore = new Date(Date.now() - 60 * 60 * 1000);
      const stale = await tx.select().from(attachments).where(and(eq(attachments.status, "pending"), lte(attachments.createdAt, staleBefore))).for("update", { skipLocked: true }).limit(limit);
      for (const row of stale) {
        await tx.insert(attachmentObjectCleanupQueue).values({ bucketName: row.bucketName, objectKey: row.objectKey }).onConflictDoNothing();
        await tx.delete(attachments).where(eq(attachments.id, row.id));
      }
      const jobs = await tx.select().from(attachmentObjectCleanupQueue).where(and(lte(attachmentObjectCleanupQueue.availableAt, new Date()), lt(attachmentObjectCleanupQueue.attempts, maxCleanupGeneration))).orderBy(asc(attachmentObjectCleanupQueue.availableAt)).for("update", { skipLocked: true }).limit(limit);
      const leasedJobs = [];
      for (const job of jobs) {
        const leaseUntil = new Date(Date.now() + 5 * 60 * 1000);
        const [claim] = await tx.update(attachmentObjectCleanupQueue)
          .set({ availableAt: leaseUntil, attempts: sql`${attachmentObjectCleanupQueue.attempts} + 1` })
          .where(eq(attachmentObjectCleanupQueue.id, job.id))
          .returning({ generation: attachmentObjectCleanupQueue.attempts });
        if (claim) leasedJobs.push({ ...job, generation: claim.generation });
      }
      return leasedJobs;
    });
    for (const job of jobs) {
      try {
        await s3Storage.delete(job.bucketName, job.objectKey);
        await db.update(attachmentObjectCleanupQueue).set({
          availableAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
        }).where(and(eq(attachmentObjectCleanupQueue.id, job.id), eq(attachmentObjectCleanupQueue.attempts, job.generation)));
      } catch {
        await db.update(attachmentObjectCleanupQueue).set({ availableAt: new Date(Date.now() + Math.min(3_600_000, 1000 * 2 ** Math.min(job.generation - 1, 12))) }).where(and(eq(attachmentObjectCleanupQueue.id, job.id), eq(attachmentObjectCleanupQueue.attempts, job.generation)));
      }
    }
  }
}
