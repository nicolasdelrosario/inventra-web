import { ConflictError } from "@/core/errors";
import { getUniqueViolationConstraint } from "@/server/db/utils";

export function rethrowCatalogWriteError(error: unknown, sku: string): never {
  switch (getUniqueViolationConstraint(error)) {
    case "products_sku_company_unique_idx":
    case "product_variants_sku_company_unique_idx":
      throw new ConflictError(`El SKU «${sku}» ya está en uso en esta empresa.`);
    case "products_barcode_company_unique_idx":
      throw new ConflictError("El código de barras ya está en uso en esta empresa.");
  }

  throw error;
}
