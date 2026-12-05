import Link from "next/link";

import { PurchaseOrderDraftConflictError } from "@/models/purchase-orders/errors";

export function PurchaseOrderDraftConflict({ href, hasLocalEdits }: { href: string; hasLocalEdits?: boolean }) {
  return (
    <div role="alert" className="grid gap-1 text-sm">
      <p className="text-destructive">
        {PurchaseOrderDraftConflictError.description}
        {hasLocalEdits && " Tus cambios siguen en el formulario."}
      </p>
      <Link
        href={href}
        target="_blank"
        rel="noopener"
        prefetch={false}
        className="w-fit underline underline-offset-4"
      >
        Abrir versión guardada en otra pestaña
      </Link>
    </div>
  );
}
