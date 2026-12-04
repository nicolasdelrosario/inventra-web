import { ArrowLeft } from "lucide-react";
import Link from "next/link";

import { Shell } from "@/components/shell";
import { Button } from "@/components/ui/button";
import { Routes } from "@/core/routes";
import { verifySession } from "@/lib/dal";
import { Permission } from "@/lib/rbac/permissions";
import { PurchaseOrderForm } from "@/models/purchase-orders/components/purchase-order-form";
import { PurchaseOrdersService } from "@/models/purchase-orders/mvc/service";

export default async function NewPurchaseOrderPage() {
  const session = await verifySession(Permission.CREATE_ORDER);
  const options = await PurchaseOrdersService.getFormOptions(session.companyId);

  return (
    <Shell className="min-w-0 px-4 pt-8 sm:px-6 sm:pt-10">
      <div className="mx-auto grid w-full max-w-5xl min-w-0 gap-6">
        <header className="border-b pb-7">
          <Button asChild size="sm" variant="link" className="mb-2 px-0">
            <Link href={Routes.purchaseOrders.path}>
              <ArrowLeft /> Órdenes de compra
            </Link>
          </Button>
          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
            Nueva orden de compra
          </h1>
        </header>
        <PurchaseOrderForm options={options} />
      </div>
    </Shell>
  );
}
