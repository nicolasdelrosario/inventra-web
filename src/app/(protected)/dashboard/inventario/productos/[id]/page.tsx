import { notFound } from "next/navigation";
import { Suspense } from "react";

import { FeatureFlagsProvider } from "@/app/(protected)/dashboard/components/providers/feature-flags-provider";
import { ProductHeader } from "@/app/(protected)/dashboard/inventario/productos/[id]/components/product-header";
import { ProductHeaderSkeleton } from "@/app/(protected)/dashboard/inventario/productos/[id]/components/product-header-skeleton";
import { ProductInfoCard } from "@/app/(protected)/dashboard/inventario/productos/[id]/components/product-info-card";
import { ProductInfoCardSkeleton } from "@/app/(protected)/dashboard/inventario/productos/[id]/components/product-info-card-skeleton";
import { DataTableSkeleton } from "@/components/data-table/data-table-skeleton";
import { Shell } from "@/components/shell";
import { ServiceError } from "@/core/errors";
import { verifySession } from "@/lib/dal";
import { getValidFilters } from "@/lib/data-table";
import { Permission } from "@/lib/rbac/permissions";
import { hasPermission } from "@/lib/rbac/roles";
import { EntityAttachments } from "@/models/attachments/components/entity-attachments";
import { ProductOptionsTable } from "@/models/product-options/components/product-options-table";
import { ProductOptionsService } from "@/models/product-options/mvc/service";
import { productOptionsSearchParamsCache } from "@/models/product-options/schemas";
import { ProductSuppliersTable } from "@/models/product-suppliers/components/product-suppliers-table";
import { ProductSuppliersService } from "@/models/product-suppliers/mvc/service";
import { productSuppliersSearchParamsCache } from "@/models/product-suppliers/schemas";
import { ProductVariantsTable } from "@/models/product-variants/components/product-variants-table";
import { ProductVariantsService } from "@/models/product-variants/mvc/service";
import { productVariantsSearchParamsCache } from "@/models/product-variants/schemas";
import { ProductsService } from "@/models/products/mvc/service";
import { SearchParams } from "@/types";

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<SearchParams>;
};

export default function Page(props: Props) {
  return (
    <Shell className="min-w-0 px-4 pt-8 sm:px-6 sm:pt-10">
      <Suspense fallback={<ProductHeaderSkeleton />}>
        <ProductHeaderWrapper params={props.params} />
      </Suspense>

      <Suspense fallback={<ProductInfoCardSkeleton />}>
        <ProductInfoCardWrapper params={props.params} />
      </Suspense>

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
        <FeatureFlagsProvider>
          <ProductSuppliersTableWrapper {...props} />
        </FeatureFlagsProvider>
      </Suspense>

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
        <FeatureFlagsProvider>
          <ProductOptionsTableWrapper {...props} />
        </FeatureFlagsProvider>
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
        <FeatureFlagsProvider>
          <ProductVariantsTableWrapper {...props} />
        </FeatureFlagsProvider>
      </Suspense>
    </Shell>
  );
}

async function ProductHeaderWrapper({ params }: Pick<Props, "params">) {
  const { id: productId } = await params;
  const session = await verifySession(Permission.READ_PRODUCT);

  const product = await getProductOrNotFound(productId, session.companyId);

  return <ProductHeader product={product} />;
}

async function ProductInfoCardWrapper({ params }: Pick<Props, "params">) {
  const { id: productId } = await params;
  const session = await verifySession(Permission.READ_PRODUCT);

  const product = await getProductOrNotFound(productId, session.companyId);

  return (
    <>
      <ProductInfoCard product={product} />
      <EntityAttachments
        entityType="product"
        entityId={productId}
        canUpload={hasPermission(session.role, Permission.UPDATE_PRODUCT)}
        canDelete={hasPermission(session.role, Permission.UPDATE_PRODUCT)}
      />
    </>
  );
}

async function getProductOrNotFound(productId: string, companyId: string) {
  try {
    return await ProductsService.getById(productId, companyId);
  } catch (error) {
    if (error instanceof ServiceError) notFound();
    throw error;
  }
}

async function ProductSuppliersTableWrapper({ params, searchParams }: Props) {
  const { id: productId } = await params;
  const search = productSuppliersSearchParamsCache.parse(await searchParams);
  const validFilters = getValidFilters(search.filters);
  const session = await verifySession(Permission.READ_PRODUCT);
  await verifySession(Permission.READ_SUPPLIER);

  const promises = Promise.all([
    ProductSuppliersService.getByProduct(
      productId,
      { ...search, filters: validFilters },
      session.companyId
    ),
  ]);

  return <ProductSuppliersTable promises={promises} productId={productId} />;
}

async function ProductOptionsTableWrapper({ params, searchParams }: Props) {
  const { id: productId } = await params;
  const search = productOptionsSearchParamsCache.parse(await searchParams);
  const validFilters = getValidFilters(search.filters);
  const session = await verifySession(Permission.READ_PRODUCT);
  await verifySession(Permission.READ_VARIANT);

  const promise = Promise.all([
    ProductOptionsService.getByProduct(
      productId,
      { ...search, filters: validFilters },
      session.companyId
    ),
  ]);

  return <ProductOptionsTable promises={promise} productId={productId} />;
}

async function ProductVariantsTableWrapper({ params, searchParams }: Props) {
  const { id: productId } = await params;
  const search = productVariantsSearchParamsCache.parse(await searchParams);
  const validFilters = getValidFilters(search.filters);
  const session = await verifySession(Permission.READ_PRODUCT);
  await verifySession(Permission.READ_VARIANT);

  const promises = Promise.all([
    ProductVariantsService.getByProduct(
      productId,
      { ...search, filters: validFilters },
      session.companyId
    ),
    ProductOptionsService.getAllByProduct(productId, session.companyId),
    getProductOrNotFound(productId, session.companyId),
  ]);

  return <ProductVariantsTable promises={promises} productId={productId} />;
}
