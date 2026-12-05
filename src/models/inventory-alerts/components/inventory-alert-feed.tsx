import Link from "next/link";

import { Button } from "@/components/ui/button";
import { Routes } from "@/core/routes";
import { InventoryAlertList } from "@/models/inventory-alerts/components/inventory-alert-list";
import { MarkAlertReadButton } from "@/models/inventory-alerts/components/mark-alert-read-button";
import type { InventoryAlertsService } from "@/models/inventory-alerts/mvc/service";

type Props = {
  result: Awaited<ReturnType<typeof InventoryAlertsService.listPage>>;
  path: typeof Routes.alerts.path | typeof Routes.notifications.path;
  unreadOnly?: boolean;
};

export function InventoryAlertFeed({ result, path, unreadOnly = false }: Props) {
  const { alerts, page, pageCount, unreadCount } = result;

  function href(nextPage: number, onlyUnread = unreadOnly) {
    return {
      pathname: path,
      query: {
        ...(nextPage > 1 ? { page: nextPage } : {}),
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
                Sin leer ({unreadCount})
              </Link>
            </Button>
          </nav>
          <span role="status" className="sr-only">
            {unreadCount === 1 ? "1 alerta sin leer" : `${unreadCount} alertas sin leer`}
          </span>
          {unreadCount > 0 && <MarkAlertReadButton />}
        </div>
      )}
      <InventoryAlertList
        alerts={alerts}
        emptyMessage={unreadOnly ? "No tienes alertas sin leer." : undefined}
      />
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
