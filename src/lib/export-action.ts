"use server";

import { verifySession } from "@/lib/dal";
import { getValidFilters } from "@/lib/data-table";
import {
  EXPORT_ROW_LIMIT,
  type ExportResource,
  exportSearchParams,
  limitExportRows,
  projectExportRow,
} from "@/lib/export";
import { Permission } from "@/lib/rbac/permissions";
import { hasPermission } from "@/lib/rbac/roles";
import { WORKSPACE_CHANGED_MESSAGE, workspaceSessionKey } from "@/lib/workspace-session";
import { CategoriesService } from "@/models/categories/mvc/service";
import { categoriesSearchParamsCache } from "@/models/categories/schemas";
import { KardexService } from "@/models/kardex/mvc/service";
import { kardexSearchParamsCache } from "@/models/kardex/schemas";
import { LotsService } from "@/models/lots/mvc/service";
import { lotsSearchParamsCache } from "@/models/lots/schemas";
import { MembershipsService } from "@/models/memberships/mvc/service";
import { membersSearchParamsCache } from "@/models/memberships/schemas";
import { MovementItemsService } from "@/models/movement-items/mvc/service";
import { movementItemsSearchParamsCache } from "@/models/movement-items/schemas";
import { MovementsService } from "@/models/movements/mvc/service";
import { movementsSearchParamsCache } from "@/models/movements/schemas";
import { ProductOptionsService } from "@/models/product-options/mvc/service";
import { productOptionsSearchParamsCache } from "@/models/product-options/schemas";
import { ProductSuppliersService } from "@/models/product-suppliers/mvc/service";
import { productSuppliersSearchParamsCache } from "@/models/product-suppliers/schemas";
import { ProductVariantsService } from "@/models/product-variants/mvc/service";
import { productVariantsSearchParamsCache } from "@/models/product-variants/schemas";
import { scopeLegacyProductDetailParams } from "@/models/products/detail-search-params";
import { ProductsService } from "@/models/products/mvc/service";
import { productsSearchParamsCache } from "@/models/products/schemas";
import { StocksService } from "@/models/stocks/mvc/service";
import { stockSearchParamsCache } from "@/models/stocks/schemas";
import { SuppliersService } from "@/models/suppliers/mvc/service";
import { suppliersSearchParamsCache } from "@/models/suppliers/schemas";
import { TagsService } from "@/models/tags/mvc/service";
import { tagsSearchParamsCache } from "@/models/tags/schemas";
import { UnitsOfMeasureService } from "@/models/units-of-measure/mvc/service";
import { unitsOfMeasureSearchParamsCache } from "@/models/units-of-measure/schemas";
import { WarehousesService } from "@/models/warehouses/mvc/service";
import { warehousesSearchParamsCache } from "@/models/warehouses/schemas";

const exports = {
  categories: {
    permission: Permission.READ_CATEGORY,
    cache: categoriesSearchParamsCache,
    list: (
      input: Parameters<typeof CategoriesService.getAll>[0],
      companyId: string
    ) => CategoriesService.getAll(input, companyId),
  },
  products: {
    permission: Permission.READ_PRODUCT,
    cache: productsSearchParamsCache,
    list: (
      input: Parameters<typeof ProductsService.getAll>[0],
      companyId: string
    ) =>
      ProductsService.getAll(input, companyId, { includeCustomFieldValues: false }),
  },
  suppliers: {
    permission: Permission.READ_SUPPLIER,
    cache: suppliersSearchParamsCache,
    list: (
      input: Parameters<typeof SuppliersService.getAll>[0],
      companyId: string
    ) => SuppliersService.getAll(input, companyId),
  },
  warehouses: {
    permission: Permission.READ_WAREHOUSE,
    cache: warehousesSearchParamsCache,
    list: (
      input: Parameters<typeof WarehousesService.getAll>[0],
      companyId: string
    ) => WarehousesService.getAll(input, companyId),
  },
  stocks: {
    permission: Permission.READ_STOCK,
    cache: stockSearchParamsCache,
    list: (
      input: Parameters<typeof StocksService.getAll>[0],
      companyId: string
    ) => StocksService.getAll(input, companyId),
  },
  lots: {
    permission: Permission.READ_BATCH,
    cache: lotsSearchParamsCache,
    list: (
      input: Parameters<typeof LotsService.getAll>[0],
      companyId: string
    ) => LotsService.getAll(input, companyId),
  },
  movements: {
    permission: Permission.READ_MOVEMENT,
    cache: movementsSearchParamsCache,
    list: (
      input: Parameters<typeof MovementsService.getAll>[0],
      companyId: string
    ) => MovementsService.getAll(input, companyId),
  },
  kardex: {
    permission: Permission.READ_KARDEX,
    cache: kardexSearchParamsCache,
    list: (
      input: Parameters<typeof KardexService.getAll>[0],
      companyId: string
    ) => KardexService.getAll(input, companyId),
  },
  members: {
    permission: Permission.READ_USER,
    cache: membersSearchParamsCache,
    list: (
      input: Parameters<typeof MembershipsService.getAll>[1],
      companyId: string
    ) => MembershipsService.getAll(companyId, input),
  },
  tags: {
    permission: Permission.READ_TAGS,
    cache: tagsSearchParamsCache,
    list: (
      input: Parameters<typeof TagsService.getAll>[0],
      companyId: string
    ) => TagsService.getAll(input, companyId),
  },
  units: {
    permission: Permission.READ_UNIT,
    cache: unitsOfMeasureSearchParamsCache,
    list: (
      input: Parameters<typeof UnitsOfMeasureService.getAll>[0],
      companyId: string
    ) => UnitsOfMeasureService.getAll(input, companyId),
  },
  options: {
    permission: Permission.READ_PRODUCT,
    cache: productOptionsSearchParamsCache,
    list: (
      input: Parameters<typeof ProductOptionsService.getByProduct>[1],
      companyId: string,
      productId?: string
    ) =>
      productId
        ? ProductOptionsService.getByProduct(productId, input, companyId)
        : Promise.resolve({ data: [] }),
  },
  variants: {
    permission: Permission.READ_VARIANT,
    cache: productVariantsSearchParamsCache,
    list: (
      input: Parameters<typeof ProductVariantsService.getByProduct>[1],
      companyId: string,
      productId?: string
    ) =>
      productId
        ? ProductVariantsService.getByProduct(productId, input, companyId)
        : Promise.resolve({ data: [] }),
  },
  productSuppliers: {
    permission: Permission.READ_PRODUCT,
    cache: productSuppliersSearchParamsCache,
    list: (
      input: Parameters<typeof ProductSuppliersService.getByProduct>[1],
      companyId: string,
      productId?: string
    ) =>
      productId
        ? ProductSuppliersService.getByProduct(productId, input, companyId)
        : Promise.resolve({ data: [] }),
  },
  movementItems: {
    permission: Permission.READ_MOVEMENT,
    cache: movementItemsSearchParamsCache,
    list: (
      input: Parameters<typeof MovementItemsService.getByMovement>[1],
      companyId: string,
      movementId?: string,
      includeAppliedCosts = false
    ) =>
      movementId
        ? MovementItemsService.getByMovement(movementId, input, companyId, includeAppliedCosts)
        : Promise.resolve({ data: [] }),
  },
} satisfies Record<ExportResource, unknown>;

export async function getAllExportRows(
  resource: ExportResource,
  query: string,
  scopeId?: string,
  expectedWorkspace?: string
): Promise<{
  rows: Record<string, unknown>[];
  truncated: boolean;
  limit: number;
}> {
  if (typeof resource !== "string" || !Object.hasOwn(exports, resource))
    throw new Error("Exportación no admitida");
  if (typeof query !== "string" || query.length > 8192)
    throw new Error("Solicitud de exportación inválida");
  const isProductDetail = resource === "options" || resource === "variants" || resource === "productSuppliers";
  if (
    (isProductDetail || resource === "movementItems") &&
    (typeof scopeId !== "string" ||
      !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
        scopeId
      ))
  )
    throw new Error("Falta el identificador del listado");
  const config = exports[resource];
  const session = await verifySession(config.permission);
  if (expectedWorkspace !== undefined && expectedWorkspace !== workspaceSessionKey(session)) {
    throw new Error(WORKSPACE_CHANGED_MESSAGE);
  }
  if (resource === "options" || resource === "variants") {
    await verifySession(Permission.READ_PRODUCT);
    await verifySession(Permission.READ_VARIANT);
  }
  if (resource === "productSuppliers") {
    await verifySession(Permission.READ_SUPPLIER);
  }
  const searchParams = exportSearchParams(query);
  const scoped = isProductDetail ? scopeLegacyProductDetailParams(searchParams) : undefined;
  const parsedInput = await config.cache.parse(scoped ?? searchParams);
  const input = {
    ...parsedInput,
    page: 1,
    perPage: EXPORT_ROW_LIMIT + 1,
    filters: getValidFilters(parsedInput.filters),
  };
  const result = await config.list(
    input as never,
    session.companyId,
    scopeId,
    resource === "movementItems" && hasPermission(session.role, Permission.READ_KARDEX)
  );
  const { rows, truncated, limit } = limitExportRows(
    result.data as Record<string, unknown>[]
  );
  return {
    rows: rows.map((row) => projectExportRow(resource, row)),
    truncated,
    limit,
  };
}
