import { count, eq } from "drizzle-orm";

import { ServiceError } from "@/core/errors";
import { db } from "@/server/db";
import {
  demoSpaces,
  movements,
  products,
  warehouses,
} from "@/server/db/schema";

type Transaction = Parameters<Parameters<typeof db.transaction>[0]>[0];

const limits = { products: 100, movements: 500, warehouses: 10 } as const;

export async function lockDemoSpace(tx: Transaction, companyId: string) {
  const [demo] = await tx
    .select({ companyId: demoSpaces.companyId })
    .from(demoSpaces)
    .where(eq(demoSpaces.companyId, companyId))
    .for("update");
  return demo !== undefined;
}

export async function enforceDemoQuota(
  tx: Transaction,
  companyId: string,
  resource: keyof typeof limits
) {
  if (!(await lockDemoSpace(tx, companyId))) return;

  const usage =
    resource === "products"
      ? await tx
          .select({ count: count() })
          .from(products)
          .where(eq(products.companyId, companyId))
      : resource === "movements"
        ? await tx
            .select({ count: count() })
            .from(movements)
            .where(eq(movements.companyId, companyId))
        : await tx
            .select({ count: count() })
            .from(warehouses)
            .where(eq(warehouses.companyId, companyId));
  if ((usage[0]?.count ?? 0) >= limits[resource])
    throw new ServiceError(`Límite de ${resource} de la demo alcanzado`);
}
