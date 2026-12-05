import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";

import { Shell } from "@/components/shell";
import { Button } from "@/components/ui/button";
import { PurchaseOrderStatus } from "@/core/constants";
import { ServiceError } from "@/core/errors";
import { Routes } from "@/core/routes";
import { verifySession } from "@/lib/dal";
import { formatDate } from "@/lib/format";
import { parseAsTablePage } from "@/lib/parsers";
import { Permission } from "@/lib/rbac/permissions";
import { hasPermission } from "@/lib/rbac/roles";
import { idParamsSchema } from "@/lib/schemas";
import { EntityAttachments } from "@/models/attachments/components/entity-attachments";
import { PurchaseOrderActions } from "@/models/purchase-orders/components/purchase-order-actions";
import { PurchaseOrderForm } from "@/models/purchase-orders/components/purchase-order-form";
import { PurchaseOrderItems } from "@/models/purchase-orders/components/purchase-order-items";
import { PurchaseOrderReceiptHistory } from "@/models/purchase-orders/components/purchase-order-receipt-history";
import { PurchaseOrderReceiptQueryProvider, PurchaseOrderReceiptStatus } from "@/models/purchase-orders/components/purchase-order-receipt-query";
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
  const [pathParams, search, session] = await Promise.all([
    params,
    searchParams,
    verifySession(Permission.READ_ORDER),
  ]);
  const parsed = idParamsSchema.safeParse(pathParams);
  if (!parsed.success) notFound();
  const { id } = parsed.data;
  const canReceive = hasPermission(session.role, Permission.RECEIVE_ORDER);
  const canReadLots = hasPermission(session.role, Permission.READ_BATCH);
  const canReadMovements = hasPermission(session.role, Permission.READ_MOVEMENT);
  const canReadSupplier = hasPermission(session.role, Permission.READ_SUPPLIER);
  const receiptPage = parseAsTablePage.parseServerSide(search.recepciones);
  const { order, lots, history } = await PurchaseOrdersService.getDetail(id, session.companyId, {
    canReceive,
    receiptPage,
    includeLots: canReadLots,
    includeMovements: canReadMovements,
  }).catch((error: unknown) => {
    if (error instanceof ServiceError) notFound();
    throw error;
  });

  const isDraft = order.status === PurchaseOrderStatus.DRAFT;
  const canEdit = isDraft && hasPermission(session.role, Permission.UPDATE_ORDER);
  const canSend = isDraft && hasPermission(session.role, Permission.APPROVE_ORDER);
  const canCancel = isDraft && hasPermission(session.role, Permission.DELETE_ORDER);
  const listSearch = purchaseOrdersSearchParamsCache.parse(search);
  const orderHref = purchaseOrdersHref(listSearch, `${Routes.purchaseOrders.path}/${order.id}`);
  const receiptStorageKey = `inventra:receipt:${session.companyId}:${session.userId}:${id}`;
  const options = canEdit ? await PurchaseOrdersService.getFormOptions(session.companyId) : null;
  const actionProps = {
    id: order.id,
    orderHref,
    updatedAt: order.updatedAt.toISOString(),
    status: order.status,
    supplierActive: order.supplierActive,
    catalogReady: order.items.length > 0 && order.items.every(({ catalogActive }) => catalogActive),
    canSend,
    canCancel,
    canReceive,
    canReadLots,
    canReadMovements,
    warehouse: order.warehouseId && order.warehouseName
      ? { id: order.warehouseId, name: order.warehouseName, isActive: order.warehouseActive }
      : null,
    receiptStorageKey,
    items: order.items,
    lots,
  };

  return (
    <Shell className="min-w-0 px-4 pt-8 sm:px-6 sm:pt-10">
      <PurchaseOrderReceiptQueryProvider id={id} receiptPage={receiptPage} enabled={canReceive && !isDraft}>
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
              <PurchaseOrderReceiptStatus status={order.status} />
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
          <PurchaseOrderItems initialItems={order.items} isDraft={isDraft} />
          <EntityAttachments
            entityType="purchaseOrder"
            entityId={order.id}
          />
          {canEdit && options ? (
            <PurchaseOrderForm
              key={receiptStorageKey}
              options={options}
              listSearch={listSearch}
              draftActions={actionProps}
              order={{
                id: order.id,
                updatedAt: order.updatedAt.toISOString(),
                supplierId: order.supplierId,
                supplierName: order.supplierName,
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
          ) : (
            <PurchaseOrderActions key={receiptStorageKey} {...actionProps} />
          )}
          <PurchaseOrderReceiptHistory
            orderId={id}
            listSearch={listSearch}
            page={receiptPage}
            history={history}
            items={order.items}
          />
        </div>
      </PurchaseOrderReceiptQueryProvider>
    </Shell>
  );
}
