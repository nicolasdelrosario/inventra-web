import Link from "next/link";
import { notFound } from "next/navigation";

import { Shell } from "@/components/shell";
import { Button } from "@/components/ui/button";
import {
  PURCHASE_ORDER_STATUSES_LABEL,
  PurchaseOrderStatus,
} from "@/core/constants";
import { ServiceError } from "@/core/errors";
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
import { PurchaseOrdersService } from "@/models/purchase-orders/mvc/service";
import { SupplierLink } from "@/models/suppliers/components/supplier-link";

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ recepciones?: string | string[] }>;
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

  const canEdit =
    order.status === PurchaseOrderStatus.DRAFT &&
    hasPermission(session.role, Permission.UPDATE_ORDER);
  const canSend =
    order.status === PurchaseOrderStatus.DRAFT &&
    hasPermission(session.role, Permission.APPROVE_ORDER);
  const canCancel =
    order.status === PurchaseOrderStatus.DRAFT &&
    hasPermission(session.role, Permission.DELETE_ORDER);
  const canReceive = hasPermission(session.role, Permission.RECEIVE_ORDER);
  const canReadLots = hasPermission(session.role, Permission.READ_BATCH);
  const canReadSupplier = hasPermission(session.role, Permission.READ_SUPPLIER);
  const receiptPage = parseAsTablePage.parseServerSide(
    (await searchParams).recepciones
  );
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
          includeMovements: hasPermission(session.role, Permission.READ_MOVEMENT),
        })
      : Promise.resolve(null),
  ]);

  return (
    <Shell className="min-w-0 px-4 pt-8 sm:px-6 sm:pt-10">
      <div className="mx-auto grid w-full max-w-5xl min-w-0 gap-6">
        <header className="flex flex-wrap items-start justify-between gap-4 border-b pb-7">
          <div>
            <Button asChild size="sm" variant="link" className="mb-2 px-0">
              <Link href="/dashboard/operaciones/ordenes">← Órdenes</Link>
            </Button>
            <h1 className="break-words text-3xl font-semibold tracking-tight sm:text-4xl">{order.number}</h1>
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
        <section className="overflow-x-auto rounded-lg border">
          <table className="w-full text-left text-sm">
            <thead className="border-b bg-muted/50">
              <tr>
                <th className="p-3">Producto / variante</th>
                <th className="p-3">Cantidad</th>
                <th className="p-3">Recibido</th>
                <th className="p-3">Costo unitario</th>
              </tr>
            </thead>
            <tbody>
              {order.items.map((item) => (
                <tr key={item.id} className="border-b last:border-0">
                  <td className="p-3">
                    {item.productName} ·{" "}
                    {item.variantName ?? "Variante no disponible"}
                  </td>
                  <td className="p-3">{item.orderedQuantity}</td>
                  <td className="p-3">{item.receivedQuantity}</td>
                  <td className="p-3 tabular-nums">{formatSolesFromCents(item.unitCostCents)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
        <EntityAttachments
          entityType="purchaseOrder"
          entityId={order.id}
        />
        {canEdit && options && (
          <PurchaseOrderForm
            options={options}
            order={{
              id: order.id,
              updatedAt: order.updatedAt.toISOString(),
              supplierId: order.supplierId,
              warehouseId: order.warehouseId ?? "",
              warehouseName: order.warehouseName,
              expectedDate: order.expectedDate,
              notes: order.notes,
              items: order.items.map(
                ({ productId, productName, variantId, variantName, variantSku, orderedQuantity, unitCostCents }) => ({
                  productId,
                  productName,
                  variantId: variantId ?? "",
                  variantName,
                  variantSku,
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
          updatedAt={order.updatedAt.toISOString()}
          status={order.status}
          supplierActive={order.supplierActive}
          canSend={canSend}
          canCancel={canCancel}
          canReceive={canReceive}
          canReadLots={canReadLots}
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
            page={receiptPage}
            history={history}
            items={order.items}
          />
        )}
      </div>
    </Shell>
  );
}
