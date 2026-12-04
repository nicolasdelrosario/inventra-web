import Link from "next/link";

import { Shell } from "@/components/shell";
import { Button } from "@/components/ui/button";
import { PURCHASE_ORDER_STATUSES_LABEL } from "@/core/constants";
import { verifySession } from "@/lib/dal";
import { formatDate } from "@/lib/format";
import { Permission } from "@/lib/rbac/permissions";
import { hasPermission } from "@/lib/rbac/roles";
import { PurchaseOrderForm } from "@/models/purchase-orders/components/purchase-order-form";
import { PurchaseOrdersService } from "@/models/purchase-orders/mvc/service";

export default async function PurchaseOrdersPage() {
  const session = await verifySession(Permission.READ_ORDER);
  const orders = await PurchaseOrdersService.list(session.companyId);
  const canCreate = hasPermission(session.role, Permission.CREATE_ORDER);
  const options = canCreate
    ? await PurchaseOrdersService.getFormOptions(session.companyId)
    : null;

  return (
    <Shell className="min-w-0 px-4 pt-8 sm:px-6 sm:pt-10">
      <div className="mx-auto grid w-full max-w-6xl min-w-0 gap-6">
        <header className="border-b pb-7">
          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Órdenes de compra</h1>
          <p className="mt-2 text-muted-foreground">
            Prepara órdenes y registra sus recepciones.
          </p>
        </header>
        {options && <PurchaseOrderForm options={options} />}
        <section className="overflow-x-auto rounded-lg border">
          <table className="w-full text-left text-sm">
            <thead className="border-b bg-muted/50">
              <tr>
                <th className="p-3">Número</th>
                <th className="p-3">Estado</th>
                <th className="p-3">Creada</th>
                <th className="p-3" />
              </tr>
            </thead>
            <tbody>
              {orders.map((order) => (
                <tr key={order.id} className="border-b last:border-0">
                  <td className="p-3 font-medium">{order.number}</td>
                  <td className="p-3">
                    {PURCHASE_ORDER_STATUSES_LABEL[order.status]}
                  </td>
                  <td className="p-3">
                    {formatDate(order.createdAt)}
                  </td>
                  <td className="p-3 text-right">
                    <Button asChild size="sm" variant="outline">
                      <Link href={`/dashboard/operaciones/ordenes/${order.id}`}>
                        Ver
                      </Link>
                    </Button>
                  </td>
                </tr>
              ))}
              {!orders.length && (
                <tr>
                  <td
                    className="p-6 text-center text-muted-foreground"
                    colSpan={4}
                  >
                    Aún no hay órdenes.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </section>
      </div>
    </Shell>
  );
}
