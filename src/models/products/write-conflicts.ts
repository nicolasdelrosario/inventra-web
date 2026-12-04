import { ConflictError } from "@/core/errors";

export function rethrowCatalogWriteError(error: unknown, sku: string): never {
  let cause = error;

  while (typeof cause === "object" && cause !== null) {
    if ("code" in cause && cause.code === "23505" && "constraint" in cause) {
      switch (cause.constraint) {
        case "products_sku_company_unique_idx":
        case "product_variants_sku_company_unique_idx":
          throw new ConflictError(`El SKU «${sku}» ya está en uso en esta empresa.`);
        case "products_barcode_company_unique_idx":
          throw new ConflictError("El código de barras ya está en uso en esta empresa.");
      }
    }

    cause = "cause" in cause ? cause.cause : undefined;
  }

  throw error;
}
