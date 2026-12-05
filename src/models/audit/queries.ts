import { sql } from "drizzle-orm";
import * as z from "zod";

import { UserRole } from "@/core/constants";
import { LIMA_TIME_ZONE } from "@/lib/lima-calendar";
import {
  AUDIT_ENTITIES,
  type AuditedEntity,
  redactAuditValues,
} from "@/models/audit/redaction";

export const AUDIT_PAGE_SIZE = 50;
export { AUDIT_ENTITIES };
export const AUDIT_ACTIONS = ["create", "update", "delete"] as const;

const auditDate = z.iso.date().refine((value) => !value.startsWith("0000-"));

const auditFiltersSchema = z
  .object({
    entity: z.enum(AUDIT_ENTITIES).optional(),
    action: z.enum(AUDIT_ACTIONS).optional(),
    record: z.uuid().optional(),
    from: auditDate.optional(),
    to: auditDate.optional(),
  })
  .refine(({ from, to }) => !from || !to || from <= to, { path: ["to"] });

export type AuditFilters = z.infer<typeof auditFiltersSchema>;

export function parseAuditFilters(
  params: Record<string, string | string[] | undefined>
) {
  const record =
    typeof params.record === "string" ? params.record.trim() : params.record;
  return auditFiltersSchema.safeParse({
    entity: params.entity || undefined,
    action: params.action || undefined,
    record: record || undefined,
    from: params.from || undefined,
    to: params.to || undefined,
  });
}

export type AuditCursor = { createdAt: string; id: string };

export function parseAuditCursor(value: unknown): AuditCursor | null {
  if (typeof value !== "string") return null;
  const match =
    /^(\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{6}Z)~([0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12})$/i.exec(
      value
    );
  if (!match) return null;
  const timestamp = match[1]!;
  const date = new Date(timestamp);
  if (
    !Number.isFinite(date.getTime()) ||
    date.toISOString().slice(0, 19) !== timestamp.slice(0, 19)
  )
    return null;
  return { createdAt: timestamp, id: match[2]! };
}

export function formatAuditCursor(createdAt: string, id: string) {
  return `${createdAt}~${id}`;
}

export type AuditEvent = {
  id: string;
  actorType: "user" | "system";
  actorId: string | null;
  action: (typeof AUDIT_ACTIONS)[number] | "change";
  entityType: AuditedEntity;
  entityId: string;
  recordAvailable: boolean;
  beforeData: Record<string, unknown> | null;
  afterData: Record<string, unknown> | null;
  createdAt: Date;
};

function safeSnapshot(entity: AuditedEntity, value: unknown) {
  return value == null ? null : redactAuditValues(entity, value);
}

export function mapAuditEvent(row: Record<string, unknown>): AuditEvent {
  if (!AUDIT_ENTITIES.includes(row.entity_type as AuditedEntity)) {
    throw new Error("Tipo de entidad de auditoría desconocido");
  }
  const entityType = row.entity_type as AuditedEntity;
  const action =
    row.action === "create" ||
    row.action === "update" ||
    row.action === "delete"
      ? row.action
      : "change";
  return {
    id: String(row.id),
    actorType: row.actor_type as AuditEvent["actorType"],
    actorId: row.actor_id == null ? null : String(row.actor_id),
    action,
    entityType,
    entityId: String(row.entity_id),
    recordAvailable: row.record_available === true,
    beforeData: safeSnapshot(entityType, row.before_data),
    afterData: safeSnapshot(entityType, row.after_data),
    createdAt: new Date(row.created_at as string | Date),
  };
}

export async function getAuditEvents(
  role: UserRole,
  companyId: string,
  cursor?: string,
  direction: "next" | "previous" = "next",
  filters: AuditFilters = {}
) {
  if (![UserRole.ADMIN, UserRole.SUPER_ADMIN].includes(role)) {
    throw new Error("No autorizado para consultar auditoría");
  }
  const boundary = cursor === undefined ? null : parseAuditCursor(cursor);
  if (cursor !== undefined && !boundary)
    throw new Error("Cursor de auditoría inválido");
  const reverse = direction === "previous" && boundary !== null;
  const order = reverse ? sql`ASC` : sql`DESC`;
  const comparison = reverse ? sql`>` : sql`<`;
  const { db } = await import("@/server/db");
  const result = await db.execute(sql`
    WITH page AS (
      SELECT id, company_id, actor_type, actor_id, action, entity_type, entity_id,
             before_data, after_data, created_at
      FROM public.audit_events
      WHERE company_id = ${companyId}::uuid
        ${filters.entity ? sql`AND entity_type = ${filters.entity}` : sql``}
        ${filters.action ? sql`AND action = ${filters.action}` : sql``}
        ${filters.record ? sql`AND entity_id = ${filters.record}::uuid` : sql``}
        ${filters.from ? sql`AND created_at >= (${filters.from}::date::timestamp AT TIME ZONE ${LIMA_TIME_ZONE})` : sql``}
        ${filters.to ? sql`AND created_at < ((${filters.to}::date + 1)::timestamp AT TIME ZONE ${LIMA_TIME_ZONE})` : sql``}
        ${boundary ? sql`AND (created_at, id) ${comparison} (${boundary.createdAt}::timestamptz, ${boundary.id}::uuid)` : sql``}
      ORDER BY created_at ${order}, id ${order}
      LIMIT ${AUDIT_PAGE_SIZE + 1}
    )
    SELECT page.*,
           to_char(page.created_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"') AS cursor_created_at,
           CASE
             WHEN page.action = 'delete' THEN false
             WHEN page.entity_type = 'products' THEN EXISTS (
               SELECT 1 FROM public.products
               WHERE products.id = page.entity_id AND products.company_id = page.company_id
             )
             WHEN page.entity_type = 'movements' THEN EXISTS (
               SELECT 1 FROM public.movements
               WHERE movements.id = page.entity_id AND movements.company_id = page.company_id
             )
             WHEN page.entity_type = 'stock' THEN EXISTS (
               SELECT 1 FROM public.stock
               WHERE stock.id = page.entity_id AND stock.company_id = page.company_id
             )
             WHEN page.entity_type = 'companies' THEN page.entity_id = page.company_id
             ELSE false
           END AS record_available
    FROM page
    ORDER BY page.created_at ${order}, page.id ${order}
  `);
  const hasNext = result.rows.length > AUDIT_PAGE_SIZE;
  const selected = result.rows.slice(0, AUDIT_PAGE_SIZE);
  if (reverse) selected.reverse();
  return {
    rows: selected.map((row) => mapAuditEvent(row as Record<string, unknown>)),
    hasNext: reverse ? true : hasNext,
    hasPrevious: reverse ? hasNext : boundary !== null,
    firstCursor: selected.length
      ? formatAuditCursor(
          String((selected[0] as Record<string, unknown>).cursor_created_at),
          String((selected[0] as Record<string, unknown>).id)
        )
      : null,
    lastCursor: selected.length
      ? formatAuditCursor(
          String(
            (selected[selected.length - 1] as Record<string, unknown>)
              .cursor_created_at
          ),
          String((selected[selected.length - 1] as Record<string, unknown>).id)
        )
      : null,
  };
}
