import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";

import { Shell } from "@/components/shell";
import { Button } from "@/components/ui/button";
import {
  PURCHASE_ORDER_STATUSES_LABEL,
  PurchaseOrderStatus,
} from "@/core/constants";
import { ServiceError } from "@/core/errors";
import { Routes } from "@/core/routes";
import { verifySession } from "@/lib/dal";
import { formatDate } from "@/lib/format";
import { formatSolesFromCents } from "@/lib/money";
import { parseAsTablePage } from "@/lib/parsers";
import { Permission } from "@/lib/rbac/permissions";
import { hasPermission } from "@/lib/rbac/roles";
import { EntityAttachments } from "@/models/attachments/components/entity-attachments";
import { PurchaseOrderActions } from "@/models/purchase-orders/components/purchase-order-actions";
import { PurchaseOrderForm } from "@/models/purchase-orders/components/purchase-order-form";
import { PurchaseOrderReceiptHistory } from "@/models/purchase-orders/components/purchase-order-receipt-history";
import { purchaseOrdersBackHref, purchaseOrdersHref } from "@/models/purchase-orders/links";
import { PurchaseOrdersService } from "@/models/purchase-orders/mvc/service";
import { purchaseOrdersSearchParamsCache } from "@/models/purchase-orders/schemas";
import { SupplierLink } from "@/models/suppliers/components/supplier-link";
import type { SearchParams } from "@/types";

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<SearchParams>;
};

export default async function PurchaseOrderDetailPage({
  params,
  searchParams,
}: Props) {
  const { id } = await params;
  const session = await verifySession(Permission.READ_ORDER);
  let order: Awaited<ReturnType<typeof PurchaseOrdersService.get>>;
  try {
    order = await PurchaseOrdersService.get(id, session.companyId);
  } catch (error) {
    if (error instanceof ServiceError) notFound();
    throw error;
  }

  const isDraft = order.status === PurchaseOrderStatus.DRAFT;
  const canEdit = isDraft && hasPermission(session.role, Permission.UPDATE_ORDER);
  const canSend = isDraft && hasPermission(session.role, Permission.APPROVE_ORDER);
  const canCancel = isDraft && hasPermission(session.role, Permission.DELETE_ORDER);
  const canReceive = hasPermission(session.role, Permission.RECEIVE_ORDER);
  const canReadLots = hasPermission(session.role, Permission.READ_BATCH);
  const canReadMovements = hasPermission(session.role, Permission.READ_MOVEMENT);
  const canReadSupplier = hasPermission(session.role, Permission.READ_SUPPLIER);
  const search = await searchParams;
  const listSearch = purchaseOrdersSearchParamsCache.parse(search);
  const orderHref = purchaseOrdersHref(listSearch, `${Routes.purchaseOrders.path}/${order.id}`);
  const receiptPage = parseAsTablePage.parseServerSide(search.recepciones);
  const receiptStorageKey = `inventra:receipt:${session.companyId}:${session.userId}:${id}`;
  const [options, lots, history] = await Promise.all([
    canEdit
      ? PurchaseOrdersService.getFormOptions(session.companyId)
      : Promise.resolve(null),
    canReceive && [PurchaseOrderStatus.SENT, PurchaseOrderStatus.PARTIAL].includes(order.status)
      ? PurchaseOrdersService.getLotsForOrder(id, session.companyId)
      : Promise.resolve([]),
    order.status === PurchaseOrderStatus.PARTIAL || order.status === PurchaseOrderStatus.RECEIVED
      ? PurchaseOrdersService.getReceiptHistory(id, session.companyId, receiptPage, {
          includeLots: canReadLots,
          includeMovements: canReadMovements,
        })
      : Promise.resolve(null),
  ]);

  return (
    <Shell className="min-w-0 px-4 pt-8 sm:px-6 sm:pt-10">
      <div className="mx-auto grid w-full max-w-5xl min-w-0 gap-6">
        <header className="flex flex-wrap items-start justify-between gap-4 border-b pb-7">
          <div>
            <Button asChild size="sm" variant="link" className="mb-2 px-0">
              <Link href={purchaseOrdersBackHref(listSearch)}>
                <ArrowLeft /> Órdenes de compra
              </Link>
            </Button>
            <h1 className="break-words text-3xl font-semibold tracking-tight tabular-nums sm:text-4xl">
              {order.number}
            </h1>
            <p className="mt-2 text-muted-foreground">
              {PURCHASE_ORDER_STATUSES_LABEL[order.status]}
            </p>
          </div>
        </header>
        <section className="grid min-w-0 gap-3 break-words sm:grid-cols-2">
          <p>
            <strong>Proveedor:</strong>{" "}
            {canReadSupplier && order.supplierName ? (
              <SupplierLink supplierId={order.supplierId} name={order.supplierName} />
            ) : order.supplierName ?? "No disponible"}
          </p>
          <p>
            <strong>Almacén:</strong> {order.warehouseName ?? "No disponible"}
            {order.warehouseName && !order.warehouseActive && " · Inactivo"}
          </p>
          <p>
            <strong>Fecha esperada:</strong>{" "}
            {formatDate(order.expectedDate, { timeZone: "UTC" }) || "—"}
          </p>
          {order.notes && (
            <p>
              <strong>Notas:</strong> {order.notes}
            </p>
          )}
        </section>
        <section aria-labelledby="order-items-heading" className="@container/order-items grid min-w-0 gap-3">
          <h2 id="order-items-heading" className="font-semibold">Partidas de la orden</h2>
          <div className="min-w-0 overflow-hidden rounded-lg border">
            <table
              role="table"
              aria-labelledby="order-items-heading"
              className="block w-full text-left text-sm @xl/order-items:table"
            >
              <thead role="rowgroup" className="sr-only border-b bg-muted/50 @xl/order-items:not-sr-only">
                <tr role="row">
                  <th role="columnheader" scope="col" className="p-3">Producto / variante</th>
                  <th role="columnheader" scope="col" className="p-3 text-right">Pedidas</th>
                  <th role="columnheader" scope="col" className="p-3 text-right">Recibidas</th>
                  <th role="columnheader" scope="col" className="p-3 text-right whitespace-nowrap">Costo unitario</th>
                </tr>
              </thead>
              <tbody role="rowgroup" className="block @xl/order-items:table-row-group">
                {order.items.map((item) => (
                  <tr
                    key={item.id}
                    role="row"
                    className="flex flex-wrap justify-between gap-x-4 gap-y-2.5 border-b p-3 last:border-0 @xl/order-items:table-row"
                  >
                    <th role="rowheader" scope="row" className="w-full min-w-0 text-left font-medium wrap-anywhere @xl/order-items:w-auto @xl/order-items:p-3">
                      <p>{item.productName}</p>
                      <p className="mt-1 text-xs font-normal text-muted-foreground">
                        {item.variantName ?? item.variantSku ?? "Variante no disponible"}
                        {item.variantName && item.variantSku && item.variantSku !== item.variantName && ` · ${item.variantSku}`}
                      </p>
                      {isDraft && !item.catalogActive && (
                        <p className="mt-1 text-xs font-normal text-destructive">
                          {item.variantId ? "Referencia inactiva para compras" : "Falta una variante activa"}
                        </p>
                      )}
                    </th>
                    <td role="cell" className="max-w-full wrap-anywhere tabular-nums @xl/order-items:p-3 @xl/order-items:text-right">
                      <span aria-hidden="true" className="block text-xs text-muted-foreground @xl/order-items:hidden">Pedidas</span>
                      {item.orderedQuantity}
                    </td>
                    <td role="cell" className="max-w-full wrap-anywhere tabular-nums @xl/order-items:p-3 @xl/order-items:text-right">
                      <span aria-hidden="true" className="block text-xs text-muted-foreground @xl/order-items:hidden">Recibidas</span>
                      {item.receivedQuantity}
                    </td>
                    <td role="cell" className="max-w-full wrap-anywhere tabular-nums @xl/order-items:p-3 @xl/order-items:text-right">
                      <span aria-hidden="true" className="block text-xs text-muted-foreground @xl/order-items:hidden">Costo unitario</span>
                      {formatSolesFromCents(item.unitCostCents)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
        <EntityAttachments
          entityType="purchaseOrder"
          entityId={order.id}
        />
        {canEdit && options && (
          <PurchaseOrderForm
            options={options}
            listSearch={listSearch}
            order={{
              id: order.id,
              updatedAt: order.updatedAt.toISOString(),
              supplierId: order.supplierId,
              warehouseId: order.warehouseId ?? "",
              warehouseName: order.warehouseName,
              expectedDate: order.expectedDate,
              notes: order.notes,
              items: order.items.map(
                ({ productId, productName, variantId, variantName, variantSku, catalogActive, orderedQuantity, unitCostCents }) => ({
                  productId,
                  productName,
                  variantId: variantId ?? "",
                  variantName,
                  variantSku,
                  catalogActive,
                  orderedQuantity,
                  unitCostCents,
                })
              ),
            }}
          />
        )}
        <PurchaseOrderActions
          key={receiptStorageKey}
          id={order.id}
          orderHref={orderHref}
          updatedAt={order.updatedAt.toISOString()}
          status={order.status}
          supplierActive={order.supplierActive}
          catalogReady={order.items.length > 0 && order.items.every(({ catalogActive }) => catalogActive)}
          canSend={canSend}
          canCancel={canCancel}
          canReceive={canReceive}
          canReadLots={canReadLots}
          canReadMovements={canReadMovements}
          warehouse={order.warehouseId && order.warehouseName
            ? { id: order.warehouseId, name: order.warehouseName, isActive: order.warehouseActive }
            : null}
          receiptStorageKey={receiptStorageKey}
          items={order.items}
          lots={lots}
        />
        {history && (
          <PurchaseOrderReceiptHistory
            orderId={id}
            listSearch={listSearch}
            page={receiptPage}
            history={history}
            items={order.items}
          />
        )}
      </div>
    </Shell>
  );
}
