import Link from "next/link";

import { Routes } from "@/core/routes";

export function SupplierLink({ supplierId, name }: { supplierId: string; name: string }) {
  return (
    <Link
      href={`${Routes.suppliers.path}/${supplierId}`}
      className="inline-block max-w-60 whitespace-normal font-medium text-action-text underline underline-offset-4 wrap-anywhere"
      prefetch={false}
    >
      {name}
    </Link>
  );
}
