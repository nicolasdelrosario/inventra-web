import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";

import { Shell } from "@/components/shell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Routes } from "@/core/routes";
import { verifySession } from "@/lib/dal";
import { Permission } from "@/lib/rbac/permissions";
import { hasPermission } from "@/lib/rbac/roles";
import { idParamsSchema } from "@/lib/schemas";
import { EntityAttachments } from "@/models/attachments/components/entity-attachments";
import { SuppliersService } from "@/models/suppliers/mvc/service";

export default async function SupplierPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await verifySession(Permission.READ_SUPPLIER);
  const parsed = idParamsSchema.safeParse(await params);
  if (!parsed.success) notFound();

  const supplier = await SuppliersService.getById(parsed.data.id, session.companyId);
  if (!supplier) notFound();

  const details = [
    ["RUC", supplier.ruc],
    ["Contacto", supplier.contact],
    ["Correo", supplier.email],
    ["Teléfono", supplier.phone],
    ["Dirección", supplier.address],
  ];

  return (
    <Shell className="min-w-0 px-4 pt-8 sm:px-6 sm:pt-10">
      <div className="mx-auto grid w-full max-w-6xl min-w-0 gap-6">
        <header className="grid min-w-0 grid-cols-[auto_minmax(0,1fr)] items-start gap-x-2 gap-y-4 border-b pb-7 sm:grid-cols-[auto_minmax(0,1fr)_auto]">
          <Button variant="ghost" size="icon" asChild className="-ml-2 shrink-0">
            <Link href={Routes.suppliers.path} aria-label="Volver a proveedores">
              <ArrowLeft aria-hidden="true" className="size-4" />
            </Link>
          </Button>
          <div className="min-w-0 space-y-3">
            <h1 className="text-3xl font-semibold tracking-tight wrap-anywhere sm:text-4xl">{supplier.name}</h1>
            <Badge variant={supplier.isActive ? "default" : "secondary"}>
              {supplier.isActive ? "Activo" : "Inactivo"}
            </Badge>
          </div>
          {hasPermission(session.role, Permission.READ_ORDER) && (
            <Button asChild size="sm" variant="outline" className="col-start-2 justify-self-start sm:col-start-3">
              <Link href={{ pathname: Routes.purchaseOrders.path, query: { supplierId: supplier.id } }}>
                Ver órdenes de compra
              </Link>
            </Button>
          )}
        </header>

        <section aria-labelledby="supplier-details" className="space-y-4 rounded-lg border p-4 sm:p-5">
          <h2 id="supplier-details" className="text-base font-semibold">Datos del proveedor</h2>
          <dl className="grid gap-x-8 gap-y-4 sm:grid-cols-2">
            {details.map(([label, value]) => (
              <div key={label} className="min-w-0 space-y-1">
                <dt className="text-sm text-muted-foreground">{label}</dt>
                <dd className="text-sm wrap-anywhere">{value || "—"}</dd>
              </div>
            ))}
            {supplier.notes && (
              <div className="min-w-0 space-y-1 sm:col-span-2">
                <dt className="text-sm text-muted-foreground">Notas</dt>
                <dd className="text-sm whitespace-pre-wrap wrap-anywhere">{supplier.notes}</dd>
              </div>
            )}
          </dl>
        </section>

        <EntityAttachments entityType="supplier" entityId={supplier.id} />
      </div>
    </Shell>
  );
}
