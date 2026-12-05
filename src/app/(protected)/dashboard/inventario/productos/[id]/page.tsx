import { notFound, redirect } from "next/navigation";
import { cache, Suspense } from "react";

import { FeatureFlagsProvider } from "@/app/(protected)/dashboard/components/providers/feature-flags-provider";
import { ProductHeader } from "@/app/(protected)/dashboard/inventario/productos/[id]/components/product-header";
import { ProductHeaderSkeleton } from "@/app/(protected)/dashboard/inventario/productos/[id]/components/product-header-skeleton";
import { ProductInfoCard } from "@/app/(protected)/dashboard/inventario/productos/[id]/components/product-info-card";
import { ProductInfoCardSkeleton } from "@/app/(protected)/dashboard/inventario/productos/[id]/components/product-info-card-skeleton";
import { DataTableSkeleton } from "@/components/data-table/data-table-skeleton";
import { Shell } from "@/components/shell";
import { ServiceError } from "@/core/errors";
import { Routes } from "@/core/routes";
import { verifySession } from "@/lib/dal";
import { getValidFilters } from "@/lib/data-table";
import { Permission } from "@/lib/rbac/permissions";
import { hasPermission } from "@/lib/rbac/roles";
import { idParamsSchema } from "@/lib/schemas";
import { EntityAttachments } from "@/models/attachments/components/entity-attachments";
import { ProductOptionsTable } from "@/models/product-options/components/product-options-table";
import { ProductOptionsService } from "@/models/product-options/mvc/service";
import { productOptionsQueryKeys, productOptionsSearchParamsCache } from "@/models/product-options/schemas";
import { ProductSuppliersTable } from "@/models/product-suppliers/components/product-suppliers-table";
import { ProductSuppliersService } from "@/models/product-suppliers/mvc/service";
import { productSuppliersQueryKeys, productSuppliersSearchParamsCache } from "@/models/product-suppliers/schemas";
import { ProductVariantsTable } from "@/models/product-variants/components/product-variants-table";
import { ProductVariantsService } from "@/models/product-variants/mvc/service";
import { productVariantsQueryKeys, productVariantsSearchParamsCache } from "@/models/product-variants/schemas";
import { scopeLegacyProductDetailParams } from "@/models/products/detail-search-params";
import { ProductsService } from "@/models/products/mvc/service";
import { StocksService } from "@/models/stocks/mvc/service";
import { SearchParams } from "@/types";

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<SearchParams>;
};

type SectionProps = Props & { companyId: string };

export default async function Page(props: Props) {
  const { companyId, role } = await verifySession(Permission.READ_PRODUCT);
  const params = idParamsSchema.safeParse(await props.params);
  if (!params.success) notFound();
  if ((await ProductsService.getNameById(params.data.id, companyId)) === undefined) notFound();
  const scoped = scopeLegacyProductDetailParams(await props.searchParams);
  if (scoped) {
    const query = new URLSearchParams();
    for (const [key, value] of Object.entries(scoped)) {
      if (value === undefined) continue;
      for (const item of Array.isArray(value) ? value : [value]) {
        query.append(key, item);
      }
    }
    const payload = query.size > 0 ? `?${query}` : "";
    redirect(`${Routes.products.path}/${params.data.id}${payload}`);
  }

  const sectionProps = { ...props, companyId };
  const canReadSuppliers = hasPermission(role, Permission.READ_SUPPLIER);
  const canReadVariants = hasPermission(role, Permission.READ_VARIANT);
  const canReadStock = hasPermission(role, Permission.READ_STOCK);
  const canReadKardex = hasPermission(role, Permission.READ_KARDEX);

  return (
    <Shell className="min-w-0 px-4 pt-8 sm:px-6 sm:pt-10">
      <Suspense fallback={<ProductHeaderSkeleton />}>
        <ProductHeaderWrapper params={props.params} companyId={companyId} />
      </Suspense>

      <Suspense fallback={<ProductInfoCardSkeleton showInventory={canReadStock} />}>
        <ProductInfoCardWrapper
          productId={params.data.id}
          companyId={companyId}
          canReadStock={canReadStock}
          canReadKardex={canReadKardex}
        />
      </Suspense>

      {canReadSuppliers && (
        <Suspense
          fallback={
            <DataTableSkeleton
              columnCount={6}
              filterCount={3}
              cellWidths={["12rem", "12rem", "10rem", "10rem", "8rem", "6rem"]}
              shrinkZero
            />
          }
        >
          <section aria-labelledby="product-suppliers-heading" className="grid min-w-0 gap-3">
            <h2 id="product-suppliers-heading" className="border-b pb-2 text-sm font-medium">Proveedores</h2>
            <FeatureFlagsProvider queryKeys={productSuppliersQueryKeys}>
              <ProductSuppliersTableWrapper {...sectionProps} />
            </FeatureFlagsProvider>
          </section>
        </Suspense>
      )}

      {canReadVariants && (
        <>
          <Suspense
            fallback={
              <DataTableSkeleton
                columnCount={2}
                filterCount={0}
                cellWidths={["12rem", "auto"]}
                shrinkZero
              />
            }
          >
            <section id="opciones" aria-labelledby="product-options-heading" className="grid min-w-0 scroll-mt-16 gap-3">
              <h2 id="product-options-heading" className="border-b pb-2 text-sm font-medium">Opciones</h2>
              <FeatureFlagsProvider queryKeys={productOptionsQueryKeys}>
                <ProductOptionsTableWrapper {...sectionProps} />
              </FeatureFlagsProvider>
            </section>
          </Suspense>

          <Suspense
            fallback={
              <DataTableSkeleton
                columnCount={8}
                filterCount={0}
                cellWidths={[
                  "3rem",
                  "12rem",
                  "8rem",
                  "10rem",
                  "8rem",
                  "8rem",
                  "6rem",
                  "3rem",
                ]}
                shrinkZero
              />
            }
          >
            <section id="variantes" aria-labelledby="product-variants-heading" className="grid min-w-0 scroll-mt-16 gap-3">
              <h2 id="product-variants-heading" className="border-b pb-2 text-sm font-medium">Variantes</h2>
              <FeatureFlagsProvider queryKeys={productVariantsQueryKeys}>
                <ProductVariantsTableWrapper {...sectionProps} />
              </FeatureFlagsProvider>
            </section>
          </Suspense>
        </>
      )}
    </Shell>
  );
}

async function ProductHeaderWrapper({ params, companyId }: Pick<SectionProps, "params" | "companyId">) {
  const { id: productId } = await params;

  const product = await getProductOrNotFound(productId, companyId);

  return <ProductHeader product={product} />;
}

async function ProductInfoCardWrapper({ productId, companyId, canReadStock, canReadKardex }: {
  productId: string;
  companyId: string;
  canReadStock: boolean;
  canReadKardex: boolean;
}) {
  const [product, stock] = await Promise.all([
    getProductOrNotFound(productId, companyId),
    canReadStock ? StocksService.getProductBalance(productId, companyId) : undefined,
  ]);

  return (
    <>
      <ProductInfoCard product={product} stock={stock} canReadKardex={canReadKardex} />
      <EntityAttachments
        entityType="product"
        entityId={productId}
      />
    </>
  );
}

const getProductOrNotFound = cache(async (productId: string, companyId: string) => {
  try {
    return await ProductsService.getById(productId, companyId);
  } catch (error) {
    if (error instanceof ServiceError) notFound();
    throw error;
  }
});

async function ProductSuppliersTableWrapper({ params, searchParams, companyId }: SectionProps) {
  const { id: productId } = await params;
  const search = productSuppliersSearchParamsCache.parse(await searchParams);
  const validFilters = getValidFilters(search.filters);

  const promises = Promise.all([
    ProductSuppliersService.getByProduct(
      productId,
      { ...search, filters: validFilters },
      companyId
    ),
  ]);

  return <ProductSuppliersTable promises={promises} productId={productId} queryKeys={productSuppliersQueryKeys} />;
}

async function ProductOptionsTableWrapper({ params, searchParams, companyId }: SectionProps) {
  const { id: productId } = await params;
  const search = productOptionsSearchParamsCache.parse(await searchParams);
  const validFilters = getValidFilters(search.filters);

  const promise = Promise.all([
    ProductOptionsService.getByProduct(
      productId,
      { ...search, filters: validFilters },
      companyId
    ),
  ]);

  return <ProductOptionsTable promises={promise} productId={productId} queryKeys={productOptionsQueryKeys} />;
}

async function ProductVariantsTableWrapper({ params, searchParams, companyId }: SectionProps) {
  const { id: productId } = await params;
  const search = productVariantsSearchParamsCache.parse(await searchParams);
  const validFilters = getValidFilters(search.filters);

  const promises = Promise.all([
    ProductVariantsService.getByProduct(
      productId,
      { ...search, filters: validFilters },
      companyId
    ),
    ProductOptionsService.getAllByProduct(productId, companyId),
    getProductOrNotFound(productId, companyId),
  ]);

  return <ProductVariantsTable promises={promises} productId={productId} queryKeys={productVariantsQueryKeys} />;
}
