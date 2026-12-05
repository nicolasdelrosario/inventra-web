import { ChevronRight, Plus } from "lucide-react";
import Link from "next/link";

import { Shell } from "@/components/shell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  PURCHASE_ORDER_STATUSES,
  PURCHASE_ORDER_STATUSES_LABEL,
} from "@/core/constants";
import { Routes } from "@/core/routes";
import { verifySession } from "@/lib/dal";
import { formatDate } from "@/lib/format";
import { Permission } from "@/lib/rbac/permissions";
import { hasPermission } from "@/lib/rbac/roles";
import { idParamsSchema } from "@/lib/schemas";
import { purchaseOrdersBackHref, purchaseOrdersHref } from "@/models/purchase-orders/links";
import { PurchaseOrdersService } from "@/models/purchase-orders/mvc/service";
import {
  PURCHASE_ORDER_SEARCH_MAX_LENGTH,
  purchaseOrdersSearchParamsCache,
} from "@/models/purchase-orders/schemas";
import { SupplierLink } from "@/models/suppliers/components/supplier-link";
import { SuppliersService } from "@/models/suppliers/mvc/service";

type Props = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default async function PurchaseOrdersPage({ searchParams }: Props) {
  const session = await verifySession(Permission.READ_ORDER);
  const search = purchaseOrdersSearchParamsCache.parse(await searchParams);
  const { q, status, page, supplierId } = search;
  const canReadSupplier = hasPermission(session.role, Permission.READ_SUPPLIER);
  const selectedSupplierId = idParamsSchema.safeParse({ id: supplierId }).data?.id;
  const [{ orders, hasNext }, supplier] = await Promise.all([
    PurchaseOrdersService.listPage(session.companyId, search),
    selectedSupplierId && canReadSupplier
      ? SuppliersService.getById(selectedSupplierId, session.companyId)
      : undefined,
  ]);
  const canCreate = hasPermission(session.role, Permission.CREATE_ORDER);
  const hasFilters = Boolean(q || status);
  const firstPageHref = purchaseOrdersBackHref({ ...search, page: 1 });

  return (
    <Shell className="min-w-0 px-4 pt-8 sm:px-6 sm:pt-10">
      <div className="mx-auto grid w-full max-w-6xl min-w-0 gap-6">
        <header className="flex flex-wrap items-center justify-between gap-3 border-b pb-7">
          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
            Órdenes de compra
          </h1>
          {canCreate && (
            <Button asChild size="sm">
              <Link
                href={purchaseOrdersHref(search, `${Routes.purchaseOrders.path}/nueva`)}
                prefetch={false}
              >
                <Plus /> Nueva orden
              </Link>
            </Button>
          )}
        </header>

        {supplierId !== null && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border px-4 py-3">
            <p className="min-w-0 text-sm">
              {supplier ? (
                <>
                  <span className="mr-2 text-muted-foreground">Proveedor</span>
                  <SupplierLink supplierId={supplier.id} name={supplier.name} />
                </>
              ) : canReadSupplier ? "Proveedor no disponible" : "Vista filtrada por proveedor"}
            </p>
            <Button asChild size="sm" variant="outline">
              <Link href={Routes.purchaseOrders.path}>Ver todas las órdenes</Link>
            </Button>
          </div>
        )}

        <form
          key={firstPageHref}
          action={Routes.purchaseOrders.path}
          method="get"
          aria-label="Filtrar órdenes"
          className="grid min-w-0 gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(9rem,1fr)_auto] sm:items-end lg:grid-cols-[minmax(12rem,24rem)_minmax(9rem,14rem)_auto]"
        >
          {supplierId !== null && <input type="hidden" name="supplierId" value={supplierId} />}
          <Field>
            <FieldLabel htmlFor="purchase-order-search">
              Número o proveedor
            </FieldLabel>
            <Input
              id="purchase-order-search"
              type="search"
              name="q"
              maxLength={PURCHASE_ORDER_SEARCH_MAX_LENGTH}
              defaultValue={q}
              placeholder="PO-000123"
            />
          </Field>
          <Field>
            <FieldLabel htmlFor="purchase-order-status">Estado</FieldLabel>
            <select
              id="purchase-order-status"
              name="status"
              defaultValue={status ?? ""}
              className="h-8 min-w-0 rounded-lg border border-input bg-background px-2.5 text-base outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 md:text-sm"
            >
              <option value="">Todos los estados</option>
              {PURCHASE_ORDER_STATUSES.map((value) => (
                <option key={value} value={value}>
                  {PURCHASE_ORDER_STATUSES_LABEL[value]}
                </option>
              ))}
            </select>
          </Field>
          <div className="flex flex-wrap gap-2">
            <Button type="submit" variant="outline">
              Filtrar
            </Button>
            {hasFilters && (
              <Button asChild variant="ghost">
                <Link href={purchaseOrdersBackHref({ ...search, q: "", status: null, page: 1 })}>
                  Limpiar
                </Link>
              </Button>
            )}
          </div>
        </form>

        {orders.length > 0 ? (
          <ul
            id="ordenes"
            aria-label="Órdenes encontradas"
            className="min-w-0 scroll-mt-16 divide-y border-y"
          >
            {orders.map((order) => (
              <li key={order.id}>
                <Link
                  href={purchaseOrdersHref(search, `${Routes.purchaseOrders.path}/${order.id}`)}
                  prefetch={false}
                  className="group grid min-w-0 gap-2 px-2 py-3 text-sm transition-colors hover:bg-muted/50 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none focus-visible:ring-inset sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center"
                >
                  <div className="min-w-0 wrap-anywhere">
                    <span className="font-medium tabular-nums group-hover:underline">
                      {order.number}
                    </span>
                    <p className="text-muted-foreground">
                      {order.supplierName ?? "Proveedor no disponible"}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
                    <Badge variant="outline">
                      {PURCHASE_ORDER_STATUSES_LABEL[order.status]}
                    </Badge>
                    <time
                      dateTime={order.createdAt.toISOString()}
                      className="text-muted-foreground tabular-nums"
                    >
                      {formatDate(order.createdAt)}
                    </time>
                    <ChevronRight
                      aria-hidden="true"
                      className="hidden size-4 text-muted-foreground sm:block"
                    />
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <div id="ordenes" className="grid scroll-mt-16 justify-items-start gap-3 border-y py-6">
            <p role="status" className="text-sm text-muted-foreground">
              {page > 1
                ? "No hay órdenes en esta página."
                : hasFilters || supplierId !== null
                  ? "No se encontraron órdenes con estos filtros."
                  : "Aún no hay órdenes de compra."}
            </p>
            {page > 1 && (
              <Button asChild size="sm" variant="outline">
                <Link href={firstPageHref}>Volver a la primera página</Link>
              </Button>
            )}
          </div>
        )}

        {orders.length > 0 && (page > 1 || hasNext) && (
          <nav
            aria-label="Paginación de órdenes"
            className="flex flex-wrap items-center gap-2"
          >
            {page > 1 && (
              <Button asChild variant="outline" size="sm">
                <Link
                  href={`${purchaseOrdersHref({ ...search, page: page - 1 })}#ordenes`}
                  prefetch={false}
                >
                  Anterior
                </Link>
              </Button>
            )}
            <span
              aria-current="page"
              className="px-1 text-sm text-muted-foreground"
            >
              Página {page}
            </span>
            {hasNext && (
              <Button asChild variant="outline" size="sm">
                <Link
                  href={`${purchaseOrdersHref({ ...search, page: page + 1 })}#ordenes`}
                  prefetch={false}
                >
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
