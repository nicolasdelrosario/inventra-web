import { sql } from "drizzle-orm";

import { type AuditedEntity,redactAuditValues } from "../redaction";

export type AuditActor =
  | { type: "user"; id: string }
  | { type: "system"; id: null };

export type AuditAction = "create" | "update" | "delete";

type AuditTransaction = {
  execute: (query: ReturnType<typeof sql>) => Promise<unknown>;
};

type WriteAuditEvent = {
  tx: AuditTransaction;
  companyId: string;
  actor: AuditActor;
  action: AuditAction;
  entityType: AuditedEntity;
  entityId: string;
  before: unknown;
  after: unknown;
};

const uuidPattern = /^[\da-f]{8}-[\da-f]{4}-[1-8][\da-f]{3}-[89ab][\da-f]{3}-[\da-f]{12}$/i;
const entityTypes = new Set<AuditedEntity>([
  "products", "companies", "memberships", "movements",
]);
const actions = new Set<AuditAction>(["create", "update", "delete"]);

function requireUuid(value: unknown, field: string): asserts value is string {
  if (typeof value !== "string" || !uuidPattern.test(value)) {
    throw new TypeError(`Invalid audit ${field}`);
  }
}

/** Write a redacted event through the caller's transaction; errors must abort that transaction. */
export async function writeAuditEvent({
  tx, companyId, actor, action, entityType, entityId, before, after,
}: WriteAuditEvent): Promise<void> {
  requireUuid(companyId, "companyId");
  requireUuid(entityId, "entityId");
  if (!actor || (actor.type !== "system" && actor.type !== "user")) {
    throw new TypeError("Invalid audit actor");
  }
  if (actor.type === "user") requireUuid(actor.id, "actor id");
  else if (actor.id !== null) throw new TypeError("Invalid system actor");
  if (!actions.has(action)) throw new TypeError("Invalid audit action");
  if (!entityTypes.has(entityType)) throw new TypeError("Invalid audit entity type");
  if (before == null && after == null) throw new TypeError("Audit event requires a snapshot");

  await tx.execute(sql`
    INSERT INTO public.audit_events
      (company_id, actor_type, actor_id, action, entity_type, entity_id, before_data, after_data)
    VALUES (
      ${companyId}::uuid, ${actor.type}, ${actor.id}::uuid, ${action},
      ${entityType}, ${entityId}::uuid,
      ${before == null ? null : JSON.stringify(redactAuditValues(entityType, before))}::jsonb,
      ${after == null ? null : JSON.stringify(redactAuditValues(entityType, after))}::jsonb
    )
  `);
}
