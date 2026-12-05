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
  "h-8 rounded-lg border border-input bg-background px-2.5 text-sm focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none aria-invalid:border-destructive";

export default async function AuditPage({ searchParams }: Props) {
  const session = await verifySession(Permission.READ_AUDIT);
  const params = await searchParams;
  const parsedFilters = parseAuditFilters(params);
  const filters = parsedFilters.data ?? {};
  const input = {
    entity: AUDIT_ENTITIES.find((value) => value === params.entity) ?? "",
    action: AUDIT_ACTIONS.find((value) => value === params.action) ?? "",
    record: filters.record ?? (typeof params.record === "string" ? params.record.slice(0, 64) : ""),
    from: typeof params.from === "string" && params.from.length === 10 ? params.from : "",
    to: typeof params.to === "string" && params.to.length === 10 ? params.to : "",
  };
  const invalidFields = new Set(parsedFilters.error?.issues.map(({ path }) => path[0]));
  const hasFilters = Object.values(filters).some(Boolean);
  const cursor = typeof params.cursor === "string" ? params.cursor : undefined;
  const direction =
    cursor && params.direction === "previous" ? "previous" : "next";
  const invalidCursor =
    params.cursor !== undefined && !parseAuditCursor(params.cursor);
  let error: string | null = null;
  if (invalidFields.size > 1) {
    error = "Revisa los campos marcados antes de filtrar.";
  } else if (invalidFields.has("record")) {
    error = "El identificador del registro debe ser un UUID válido.";
  } else if (invalidFields.has("from") || invalidFields.has("to")) {
    error = "Introduce fechas válidas. La fecha final debe ser igual o posterior a la inicial.";
  } else if (!parsedFilters.success) {
    error = "La entidad o la acción del filtro no es válida.";
  } else if (invalidCursor) {
    error = "El enlace a esta página de auditoría ya no es válido.";
  }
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
          key={JSON.stringify({ input, cursor })}
          action={Routes.audit.path}
          method="get"
          aria-label="Filtrar eventos"
          className="grid items-end gap-3 sm:grid-cols-2 lg:grid-cols-3"
        >
          <Field>
            <FieldLabel htmlFor="audit-entity">Entidad</FieldLabel>
            <select
              id="audit-entity"
              name="entity"
              defaultValue={input.entity}
              aria-invalid={invalidFields.has("entity") || undefined}
              aria-describedby={invalidFields.has("entity") ? "audit-filter-error" : undefined}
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
              defaultValue={input.action}
              aria-invalid={invalidFields.has("action") || undefined}
              aria-describedby={invalidFields.has("action") ? "audit-filter-error" : undefined}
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
              defaultValue={input.record}
              aria-invalid={invalidFields.has("record") || undefined}
              aria-describedby={invalidFields.has("record") ? "audit-filter-error" : undefined}
              maxLength={64}
              autoComplete="off"
            />
          </Field>
          {(["from", "to"] as const).map((field) => (
            <Field key={field}>
              <FieldLabel htmlFor={`audit-${field}`}>
                {field === "from" ? "Desde (Lima)" : "Hasta (Lima)"}
              </FieldLabel>
              <Input
                id={`audit-${field}`}
                name={field}
                type="date"
                max="9999-12-31"
                defaultValue={input[field]}
                aria-invalid={invalidFields.has(field) || undefined}
                aria-describedby={invalidFields.has(field) ? "audit-filter-error" : undefined}
              />
            </Field>
          ))}
          <div className="flex flex-wrap gap-2">
            <Button type="submit">Filtrar</Button>
            {(hasFilters || error) && (
              <Button asChild variant="ghost">
                <Link href={Routes.audit.path}>Limpiar</Link>
              </Button>
            )}
          </div>
        </form>

        {error ? (
          <div className="grid justify-items-start gap-3">
            <p id="audit-filter-error" role="alert" className="text-sm text-destructive">
              {error}
            </p>
            {parsedFilters.success && invalidCursor && (
              <Button asChild variant="outline">
                <Link href={auditHref(filters)}>Volver al inicio</Link>
              </Button>
            )}
          </div>
        ) : page?.rows.length ? (
          <ul aria-label="Eventos de auditoría" className="divide-y border-y">
            {page.rows.map((event) => (
              <AuditEventItem
                key={event.id}
                event={event}
                role={session.role}
                showRecordHistory={
                  Boolean(filters.action || filters.from || filters.to) ||
                  filters.entity !== event.entityType ||
                  filters.record?.toLowerCase() !== event.entityId
                }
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
