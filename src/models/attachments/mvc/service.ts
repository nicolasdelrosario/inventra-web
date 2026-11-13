import { and, asc, eq, sql } from "drizzle-orm";

import { db } from "@/server/db";
import { attachments } from "@/server/db/schema";
import { s3Storage } from "@/server/storage/s3";

export type AttachmentEntityType = "product" | "supplier" | "movement" | "purchaseOrder";
type AttachmentRow = typeof attachments.$inferSelect;
const ownerColumn = { product: "productId", supplier: "supplierId", movement: "movementId", purchaseOrder: "purchaseOrderId" } as const;
const ownerTable = { product: "products", supplier: "suppliers", movement: "movements", purchaseOrder: "purchase_orders" } as const;
export class AttachmentStorageError extends Error {
  constructor() {
    super("Attachment storage unavailable");
  }
}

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

  static async download(id: string, companyId: string, canRead: (row: AttachmentRow) => boolean) {
    const [row] = await db.select().from(attachments).where(and(eq(attachments.id, id), eq(attachments.companyId, companyId), eq(attachments.status, "ready"))).limit(1);
    if (!row || !canRead(row)) return undefined;
    try {
      return { row, bytes: await s3Storage.get(row.bucketName, row.objectKey) };
    } catch {
      throw new AttachmentStorageError();
    }
  }
}
