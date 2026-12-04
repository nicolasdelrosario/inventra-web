import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DEFAULT_LOCALE,
  MOVEMENT_REASON_LABEL,
  MOVEMENT_TYPE_LABEL,
  USER_ROLE_LABEL,
  type UserRole,
} from "@/core/constants";
import { Routes } from "@/core/routes";
import { formatDate } from "@/lib/format";
import { formatSoles, formatSolesFromCents } from "@/lib/money";
import { Permission } from "@/lib/rbac/permissions";
import { hasPermission } from "@/lib/rbac/roles";
import type { AuditEvent } from "@/models/audit/queries";

export const AUDIT_ENTITY_LABELS = {
  products: "Producto",
  companies: "Empresa",
  memberships: "Membresía",
  movements: "Movimiento",
  stock: "Reserva de stock",
} satisfies Record<AuditEvent["entityType"], string>;

export const AUDIT_ACTION_LABELS = {
  create: "Creación",
  update: "Actualización",
  delete: "Eliminación",
  change: "Cambio",
} satisfies Record<AuditEvent["action"], string>;

const fieldLabels: Record<string, string> = {
  entityId: "ID del registro",
  actorId: "ID del actor",
  name: "Nombre",
  description: "Descripción",
  sku: "SKU",
  barcode: "Código de barras",
  imageUrl: "Imagen",
  logoUrl: "Logo",
  country: "País",
  ruc: "RUC",
  industry: "Sector",
  email: "Correo electrónico",
  customFieldValuesTouched: "Cambio en campos personalizados",
  customFieldIds: "Campos personalizados",
  categoryId: "ID de categoría",
  unitOfMeasureId: "ID de unidad de medida",
  hasVariants: "Usa variantes",
  hasLots: "Usa lotes",
  minStock: "Stock mínimo",
  maxStock: "Stock máximo",
  costPriceCents: "Precio de costo",
  salePriceCents: "Precio de venta",
  isActive: "Activo",
  tagIds: "IDs de etiquetas",
  userId: "ID de usuario",
  companyId: "ID de empresa",
  role: "Rol",
  type: "Tipo de movimiento",
  reason: "Motivo",
  warehouseOriginId: "ID de almacén origen",
  warehouseDestinationId: "ID de almacén destino",
  warehouseId: "ID de almacén",
  responsibleUserId: "ID de responsable",
  productId: "ID de producto",
  variantId: "ID de variante",
  lotId: "ID de lote",
  quantity: "Cantidad",
  reservedQuantity: "Cantidad reservada",
  unitCostCents: "Costo unitario",
};

const numberFormat = new Intl.NumberFormat(DEFAULT_LOCALE);
const valueLabels: Record<string, Record<string, string>> = {
  type: MOVEMENT_TYPE_LABEL,
  reason: MOVEMENT_REASON_LABEL,
  role: USER_ROLE_LABEL,
};

function formatAuditValue(field: string, value: unknown): string {
  if (value === null) return "Sin asignar";
  if (typeof value === "boolean") return value ? "Sí" : "No";
  if (typeof value === "number") {
    if (field === "costPriceCents" || field === "salePriceCents")
      return formatSolesFromCents(value);
    // Los ítems de movimiento se auditan desde la solicitud, cuyo costo viene en soles.
    if (field === "unitCostCents") return formatSoles(value);
    return numberFormat.format(value);
  }
  if (Array.isArray(value)) {
    const names = value.flatMap((item) => {
      if (typeof item !== "string") return [];
      return field === "changedFields"
        ? Object.hasOwn(fieldLabels, item)
          ? [fieldLabels[item]]
          : []
        : [item];
    });
    return names.length || field === "changedFields"
      ? names.join(", ")
      : "Ninguno";
  }
  if (typeof value !== "string") return "";
  const labels = valueLabels[field];
  return labels
    ? Object.hasOwn(labels, value)
      ? (labels[value] ?? "")
      : ""
    : value;
}

function AuditValues({ values }: { values: Record<string, unknown> }) {
  const fields = Object.entries(values).flatMap(([field, value]) => {
    if (!Object.hasOwn(fieldLabels, field)) return [];
    const formatted = formatAuditValue(field, value);
    return formatted ? [{ field, label: fieldLabels[field], formatted }] : [];
  });

  return (
    <dl className="grid gap-2 text-sm">
      {fields.map(({ field, label, formatted }) => (
        <div
          key={field}
          className="grid min-w-0 gap-x-3 sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]"
        >
          <dt className="text-muted-foreground">{label}</dt>
          <dd className="min-w-0 wrap-anywhere">{formatted}</dd>
        </div>
      ))}
    </dl>
  );
}

function AuditSnapshot({
  title,
  values,
}: {
  title: string;
  values: Record<string, unknown>;
}) {
  const items = Array.isArray(values.items) ? values.items : [];
  return (
    <section className="min-w-0 space-y-3 border-t pt-3">
      <h3 className="text-sm font-medium">{title}</h3>
      <AuditValues values={values} />
      {items.length > 0 && (
        <div className="grid gap-2">
          <h4 className="text-sm font-medium">Partidas del movimiento</h4>
          <ul className="divide-y">
            {items.map((item: Record<string, unknown>, index) => (
              <li key={index} className="py-2">
                <AuditValues values={item} />
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}

function getRecordLink(event: AuditEvent, role: UserRole) {
  if (!event.recordAvailable) return null;
  switch (event.entityType) {
    case "products":
      return hasPermission(role, Permission.READ_PRODUCT)
        ? {
            href: `${Routes.products.path}/${event.entityId}`,
            label: "Abrir producto",
          }
        : null;
    case "movements":
      return hasPermission(role, Permission.READ_MOVEMENT)
        ? {
            href: `${Routes.movements.path}/${event.entityId}`,
            label: "Abrir movimiento",
          }
        : null;
    case "companies":
      return hasPermission(role, Permission.READ_COMPANY_SETTINGS)
        ? { href: Routes.companySettings.path, label: "Abrir configuración" }
        : null;
    case "stock":
      return hasPermission(role, Permission.READ_STOCK)
        ? {
            href: `${Routes.stock.path}?stockId=${event.entityId}`,
            label: "Abrir posición de stock",
          }
        : null;
    default:
      return null;
  }
}

export function AuditEventItem({
  event,
  role,
}: {
  event: AuditEvent;
  role: UserRole;
}) {
  const record = getRecordLink(event, role);
  const recordLabelId = `audit-record-${event.id}`;
  const hasBefore =
    event.beforeData &&
    Object.keys(event.beforeData).some(
      (field) => Object.hasOwn(fieldLabels, field) || field === "items"
    );
  const hasAfter =
    event.afterData &&
    Object.keys(event.afterData).some(
      (field) => Object.hasOwn(fieldLabels, field) || field === "items"
    );
  const changed = formatAuditValue(
    "changedFields",
    event.afterData?.changedFields
  );
  const reservedBefore = event.beforeData?.reservedQuantity;
  const reservedAfter = event.afterData?.reservedQuantity;

  return (
    <li className="grid min-w-0 gap-3 py-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2
              id={recordLabelId}
              className="flex items-baseline gap-2 font-medium"
            >
              {AUDIT_ENTITY_LABELS[event.entityType]}
              <code
                className="text-xs font-normal text-muted-foreground"
                title={event.entityId}
              >
                {event.entityId.slice(0, 8)}
              </code>
            </h2>
            <Badge variant="secondary">
              {AUDIT_ACTION_LABELS[event.action]}
            </Badge>
          </div>
          <div className="flex flex-wrap items-baseline gap-x-2 text-sm text-muted-foreground">
            <time dateTime={event.createdAt.toISOString()}>
              {formatDate(event.createdAt, {
                hour: "2-digit",
                minute: "2-digit",
                second: "2-digit",
              })}
            </time>
            <span>
              {event.actorType === "system"
                ? "Sistema"
                : `Usuario ${event.actorId?.slice(0, 8) ?? ""}`}
            </span>
          </div>
        </div>
        {record && (
          <Button asChild variant="outline" size="sm">
            <Link
              href={record.href}
              prefetch={false}
              aria-describedby={recordLabelId}
            >
              {record.label}
            </Link>
          </Button>
        )}
      </div>
      {changed && (
        <p className="text-sm text-muted-foreground">
          Campos de texto modificados · {changed}
        </p>
      )}
      {event.entityType === "stock" &&
        typeof reservedBefore === "number" && typeof reservedAfter === "number" && (
          <p className="text-sm text-muted-foreground">
            Unidades reservadas de {numberFormat.format(reservedBefore)} a {numberFormat.format(reservedAfter)}.
          </p>
        )}
      <details className="min-w-0">
        <summary className="w-fit cursor-pointer rounded-sm text-sm font-medium text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
          Ver detalles
          <span className="sr-only">
            {" "}
            de {AUDIT_ENTITY_LABELS[event.entityType].toLowerCase()}{" "}
            {event.entityId.slice(0, 8)}
          </span>
        </summary>
        <div className="mt-3 grid min-w-0 gap-4">
          <AuditValues
            values={{
              entityId: event.entityId,
              ...(event.actorId ? { actorId: event.actorId } : {}),
            }}
          />
          {(hasBefore || hasAfter) && (
            <div
              className={
                hasBefore && hasAfter
                  ? "grid gap-4 lg:grid-cols-2"
                  : "grid gap-4"
              }
            >
              {hasBefore && event.beforeData && (
                <AuditSnapshot title="Antes" values={event.beforeData} />
              )}
              {hasAfter && event.afterData && (
                <AuditSnapshot title="Después" values={event.afterData} />
              )}
            </div>
          )}
        </div>
      </details>
    </li>
  );
}
