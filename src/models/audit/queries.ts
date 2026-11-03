import { sql } from "drizzle-orm";

import { UserRole } from "@/core/constants";
import { type AuditedEntity,redactAuditValues } from "@/models/audit/redaction";

export const AUDIT_PAGE_SIZE = 50;
const auditedEntities: readonly AuditedEntity[] = ["products", "companies", "memberships", "movements"];

export type AuditCursor = { createdAt: string; id: string };

export function parseAuditCursor(value: unknown): AuditCursor | null {
  if (typeof value !== "string") return null;
  const match = /^(\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{6}Z)~([0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12})$/i.exec(value);
  if (!match) return null;
  const timestamp = match[1]!;
  const date = new Date(timestamp);
  if (!Number.isFinite(date.getTime()) || date.toISOString().slice(0, 19) !== timestamp.slice(0, 19)) return null;
  return { createdAt: timestamp, id: match[2]! };
}

export function formatAuditCursor(createdAt: string, id: string) { return `${createdAt}~${id}`; }

export type AuditEvent = {
  id: string;
  actorType: "user" | "system";
  actorId: string | null;
  action: string;
  entityType: AuditedEntity;
  entityId: string;
  beforeData: Record<string, unknown> | null;
  afterData: Record<string, unknown> | null;
  createdAt: Date;
};

function safeSnapshot(entity: AuditedEntity, value: unknown) {
  return value == null ? null : redactAuditValues(entity, value);
}

export function mapAuditEvent(row: Record<string, unknown>): AuditEvent {
  if (!auditedEntities.includes(row.entity_type as AuditedEntity)) {
    throw new Error("Tipo de entidad de auditoría desconocido");
  }
  const entityType = row.entity_type as AuditedEntity;
  const action = row.action === "create" || row.action === "update" || row.action === "delete"
    ? row.action
    : "change";
  return {
    id: String(row.id),
    actorType: row.actor_type as AuditEvent["actorType"],
    actorId: row.actor_id == null ? null : String(row.actor_id),
    action,
    entityType,
    entityId: String(row.entity_id),
    beforeData: safeSnapshot(entityType, row.before_data),
    afterData: safeSnapshot(entityType, row.after_data),
    createdAt: new Date(row.created_at as string | Date),
  };
}

export async function getAuditEvents(role: UserRole, companyId: string, cursor?: string, direction: "next" | "previous" = "next") {
  if (![UserRole.ADMIN, UserRole.SUPER_ADMIN].includes(role)) {
    throw new Error("No autorizado para consultar auditoría");
  }
  const boundary = cursor === undefined ? null : parseAuditCursor(cursor);
  if (cursor !== undefined && !boundary) throw new Error("Cursor de auditoría inválido");
  const reverse = direction === "previous";
  const comparison = reverse ? sql`>` : sql`<`;
  const { db } = await import("@/server/db");
  const result = await db.execute(sql`
    SELECT id, actor_type, actor_id, action, entity_type, entity_id,
           before_data, after_data, created_at,
           to_char(created_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"') AS cursor_created_at
    FROM public.audit_events
    WHERE company_id = ${companyId}::uuid
      AND (${boundary === null ? sql`true` : sql`(created_at, id) ${comparison} (${boundary.createdAt}::timestamptz, ${boundary.id}::uuid)`})
    ORDER BY created_at ${reverse ? sql`ASC` : sql`DESC`}, id ${reverse ? sql`ASC` : sql`DESC`}
    LIMIT ${AUDIT_PAGE_SIZE + 1}
  `);
  const hasNext = result.rows.length > AUDIT_PAGE_SIZE;
  const selected = result.rows.slice(0, AUDIT_PAGE_SIZE);
  if (reverse) selected.reverse();
  return { rows: selected.map((row) => mapAuditEvent(row as Record<string, unknown>)), hasNext: reverse ? true : hasNext, hasPrevious: reverse ? hasNext : boundary !== null,
    firstCursor: selected.length ? formatAuditCursor(String((selected[0] as Record<string, unknown>).cursor_created_at), String((selected[0] as Record<string, unknown>).id)) : null,
    lastCursor: selected.length ? formatAuditCursor(String((selected[selected.length - 1] as Record<string, unknown>).cursor_created_at), String((selected[selected.length - 1] as Record<string, unknown>).id)) : null };
}
