import Link from "next/link";

import { Shell } from "@/components/shell";
import { Button } from "@/components/ui/button";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Routes } from "@/core/routes";
import { verifySession } from "@/lib/dal";
import { Permission } from "@/lib/rbac/permissions";
import {
  AUDIT_ACTION_LABELS,
  AUDIT_ENTITY_LABELS,
  AuditEventItem,
} from "@/models/audit/components/audit-event";
import {
  AUDIT_ACTIONS,
  AUDIT_ENTITIES,
  type AuditFilters,
  getAuditEvents,
  parseAuditCursor,
  parseAuditFilters,
} from "@/models/audit/queries";

type Props = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

function auditHref(
  filters: AuditFilters,
  cursor?: string,
  direction?: "previous"
) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(filters)) {
    if (value) params.set(key, value);
  }
  if (cursor) params.set("cursor", cursor);
  if (direction) params.set("direction", direction);
  const search = params.toString();
  return search ? `${Routes.audit.path}?${search}` : Routes.audit.path;
}

const selectClass =
  "h-8 rounded-lg border border-input bg-background px-2.5 text-sm focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none";

export default async function AuditPage({ searchParams }: Props) {
  const session = await verifySession(Permission.READ_AUDIT);
  const params = await searchParams;
  const parsedFilters = parseAuditFilters(params);
  const filters = parsedFilters.data ?? {};
  const hasFilters = Boolean(
    filters.entity || filters.action || filters.record
  );
  const cursor = typeof params.cursor === "string" ? params.cursor : undefined;
  const direction =
    cursor && params.direction === "previous" ? "previous" : "next";
  const invalidCursor =
    params.cursor !== undefined && !parseAuditCursor(params.cursor);
  const error = !parsedFilters.success
    ? parsedFilters.error.issues.some((issue) => issue.path[0] === "record")
      ? "El identificador del registro debe ser un UUID válido."
      : "La entidad o la acción del filtro no es válida."
    : invalidCursor
      ? "El enlace a esta página de auditoría ya no es válido."
      : null;
  const page = error
    ? null
    : await getAuditEvents(
        session.role,
        session.companyId,
        cursor,
        direction,
        filters
      );
  const previousHref =
    page?.hasPrevious && page.firstCursor
      ? auditHref(filters, page.firstCursor, "previous")
      : null;
  const nextHref =
    page?.hasNext && page.lastCursor
      ? auditHref(filters, page.lastCursor)
      : null;

  return (
    <Shell className="min-w-0 px-4 pt-8 sm:px-6 sm:pt-10">
      <div className="mx-auto grid w-full max-w-6xl min-w-0 gap-6">
        <header className="border-b pb-7">
          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
            Auditoría de cambios
          </h1>
        </header>

        <form
          key={auditHref(filters)}
          action={Routes.audit.path}
          method="get"
          aria-label="Filtrar eventos"
          className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[minmax(8rem,1fr)_minmax(8rem,1fr)_minmax(14rem,2fr)_auto] lg:items-end"
        >
          <Field>
            <FieldLabel htmlFor="audit-entity">Entidad</FieldLabel>
            <select
              id="audit-entity"
              name="entity"
              defaultValue={filters.entity ?? ""}
              className={selectClass}
            >
              <option value="">Todas las entidades</option>
              {AUDIT_ENTITIES.map((entity) => (
                <option key={entity} value={entity}>
                  {AUDIT_ENTITY_LABELS[entity]}
                </option>
              ))}
            </select>
          </Field>
          <Field>
            <FieldLabel htmlFor="audit-action">Acción</FieldLabel>
            <select
              id="audit-action"
              name="action"
              defaultValue={filters.action ?? ""}
              className={selectClass}
            >
              <option value="">Todas las acciones</option>
              {AUDIT_ACTIONS.map((action) => (
                <option key={action} value={action}>
                  {AUDIT_ACTION_LABELS[action]}
                </option>
              ))}
            </select>
          </Field>
          <Field>
            <FieldLabel htmlFor="audit-record">ID del registro</FieldLabel>
            <Input
              id="audit-record"
              name="record"
              defaultValue={filters.record ?? ""}
              maxLength={64}
              autoComplete="off"
            />
          </Field>
          <div className="flex flex-wrap gap-2">
            <Button type="submit">Filtrar</Button>
            {hasFilters && (
              <Button asChild variant="ghost">
                <Link href={Routes.audit.path}>Limpiar</Link>
              </Button>
            )}
          </div>
        </form>

        {error ? (
          <div className="grid justify-items-start gap-3">
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
            <Button asChild variant="outline">
              <Link href={auditHref(filters)}>Volver al inicio</Link>
            </Button>
          </div>
        ) : page?.rows.length ? (
          <ul aria-label="Eventos de auditoría" className="divide-y border-y">
            {page.rows.map((event) => (
              <AuditEventItem
                key={event.id}
                event={event}
                role={session.role}
              />
            ))}
          </ul>
        ) : (
          <div className="grid justify-items-start gap-3">
            <p role="status" className="text-sm text-muted-foreground">
              {cursor
                ? "No hay eventos en esta página."
                : hasFilters
                  ? "No se encontraron eventos con estos filtros."
                  : "Todavía no hay eventos de auditoría."}
            </p>
            {cursor && (
              <Button asChild variant="outline">
                <Link href={auditHref(filters)}>Volver al inicio</Link>
              </Button>
            )}
          </div>
        )}

        {(previousHref || nextHref) && (
          <nav
            aria-label="Paginación de auditoría"
            className="flex flex-wrap gap-3"
          >
            {previousHref && (
              <Button asChild variant="outline">
                <Link href={previousHref} prefetch={false}>
                  Anterior
                </Link>
              </Button>
            )}
            {nextHref && (
              <Button asChild variant="outline">
                <Link href={nextHref} prefetch={false}>
                  Siguiente
                </Link>
              </Button>
            )}
          </nav>
        )}
      </div>
    </Shell>
  );
}
