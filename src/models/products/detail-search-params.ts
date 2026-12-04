import { getTableColumns } from "drizzle-orm";

import { getFiltersStateParser, getSortingStateParser } from "@/lib/parsers";
import { productOptionsQueryKeys } from "@/models/product-options/schemas";
import { productSuppliersQueryKeys } from "@/models/product-suppliers/schemas";
import { productVariantsQueryKeys } from "@/models/product-variants/schemas";
import { productOptions, productSuppliers, productVariants } from "@/server/db/schema";
import type { SearchParams } from "@/types";

const tables = [
  {
    queryKeys: productSuppliersQueryKeys,
    columns: [...Object.keys(getTableColumns(productSuppliers)), "supplierName"],
  },
  {
    queryKeys: productOptionsQueryKeys,
    columns: Object.keys(getTableColumns(productOptions)),
  },
  {
    queryKeys: productVariantsQueryKeys,
    columns: Object.keys(getTableColumns(productVariants)),
  },
];

function firstValue(value: SearchParams[string]) {
  return Array.isArray(value) ? value[0] ?? "" : value ?? "";
}

export function scopeLegacyProductDetailParams(search: SearchParams): SearchParams | undefined {
  const sorting = search.sort === undefined ? null : getSortingStateParser().parse(firstValue(search.sort));
  const filters = search.filters === undefined ? null : getFiltersStateParser().parse(firstValue(search.filters));
  let scopedSearch: SearchParams | undefined;

  for (const { queryKeys, columns } of tables) {
    for (const [key, scopedKey] of Object.entries(queryKeys)) {
      if (search[key] === undefined) continue;
      scopedSearch ??= { ...search };
      delete scopedSearch[key];

      if (scopedSearch[scopedKey] !== undefined) continue;
      if (key === "sort" || key === "filters") {
        const criteria = key === "sort" ? sorting : filters;
        if (criteria) {
          const supported = criteria.filter(({ id }) => columns.includes(id));
          if (supported.length > 0 || criteria.length === 0)
            scopedSearch[scopedKey] = JSON.stringify(supported);
        }
      } else {
        scopedSearch[scopedKey] = search[key];
      }
    }
  }

  return scopedSearch;
}
