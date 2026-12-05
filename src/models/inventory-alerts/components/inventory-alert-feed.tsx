import Link from "next/link";

import { Button } from "@/components/ui/button";
import { Field, FieldLabel } from "@/components/ui/field";
import { Routes } from "@/core/routes";
import { InventoryAlertList } from "@/models/inventory-alerts/components/inventory-alert-list";
import { MarkAlertReadButton } from "@/models/inventory-alerts/components/mark-alert-read-button";
import type { InventoryAlertsService } from "@/models/inventory-alerts/mvc/service";
import type { InventoryAlertType } from "@/models/inventory-alerts/schemas";

type Props = {
  result: Awaited<ReturnType<typeof InventoryAlertsService.listPage>>;
  path: typeof Routes.alerts.path | typeof Routes.notifications.path;
  type: InventoryAlertType | null;
  unreadOnly?: boolean;
};

const alertTypeLabels: Record<InventoryAlertType, string> = {
  stock_low: "Stock bajo",
  lot_expiring: "Lotes por vencer",
  lot_expired: "Lotes vencidos",
};

export function InventoryAlertFeed({ result, path, type, unreadOnly = false }: Props) {
  const { alerts, page, pageCount, unreadCount, unreadOfType } = result;
  const emptyMessage = unreadOnly
    ? type ? "No tienes alertas sin leer de este tipo." : "No tienes alertas sin leer."
    : type ? "No hay alertas activas de este tipo." : undefined;

  function href(nextPage: number, onlyUnread = unreadOnly) {
    return {
      pathname: path,
      query: {
        ...(nextPage > 1 ? { page: nextPage } : {}),
        ...(type ? { tipo: type } : {}),
        ...(onlyUnread ? { estado: "sin-leer" } : {}),
      },
    };
  }

  return (
    <section
      data-alert-feed=""
      tabIndex={-1}
      className="grid min-w-0 gap-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
      aria-label="Listado de alertas"
    >
      <form
        key={`${type ?? ""}-${unreadOnly}-${page}`}
        action={path}
        method="get"
        aria-label="Filtrar por tipo de alerta"
        className="grid max-w-sm grid-cols-[minmax(0,1fr)_auto] items-end gap-2"
      >
        {unreadOnly && <input type="hidden" name="estado" value="sin-leer" />}
        <Field className="min-w-0">
          <FieldLabel htmlFor="inventory-alert-type">Tipo de alerta</FieldLabel>
          <select
            id="inventory-alert-type"
            name="tipo"
            defaultValue={type ?? ""}
            className="h-8 min-w-0 rounded-lg border border-input bg-background px-2.5 text-base outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 md:text-sm"
          >
            <option value="">Todos los tipos</option>
            {Object.entries(alertTypeLabels).map(([value, label]) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </select>
        </Field>
        <Button type="submit" variant="outline">Filtrar</Button>
      </form>
      {path === Routes.notifications.path && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <nav aria-label="Filtrar notificaciones" className="flex flex-wrap gap-1">
            <Button asChild size="sm" variant={unreadOnly ? "ghost" : "default"}>
              <Link href={href(1, false)} aria-current={unreadOnly ? undefined : "true"} prefetch={false}>
                Todas
              </Link>
            </Button>
            <Button asChild size="sm" variant={unreadOnly ? "default" : "ghost"}>
              <Link href={href(1, true)} aria-current={unreadOnly ? "true" : undefined} prefetch={false}>
                Sin leer ({unreadOfType})
              </Link>
            </Button>
          </nav>
          <span role="status" className="sr-only">
            {unreadOfType === 1 ? "1 alerta sin leer" : `${unreadOfType} alertas sin leer`}
            {type && " de este tipo"}
          </span>
          {unreadCount > 0 && <MarkAlertReadButton filteredByType={Boolean(type)} />}
        </div>
      )}
      <InventoryAlertList alerts={alerts} emptyMessage={emptyMessage} />
      {pageCount > 1 && (
        <nav aria-label="Paginación de alertas" className="flex flex-wrap items-center gap-2">
          {page > 1 && (
            <Button asChild size="sm" variant="outline">
              <Link href={href(page - 1)} prefetch={false}>Anterior</Link>
            </Button>
          )}
          <span className="px-1 text-sm text-muted-foreground tabular-nums" aria-current="page">
            Página {page} de {pageCount}
          </span>
          {page < pageCount && (
            <Button asChild size="sm" variant="outline">
              <Link href={href(page + 1)} prefetch={false}>Siguiente</Link>
            </Button>
          )}
        </nav>
      )}
    </section>
  );
}
