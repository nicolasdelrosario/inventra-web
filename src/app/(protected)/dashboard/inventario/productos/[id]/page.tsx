import { redirect } from "next/navigation";
import { Suspense } from "react";

import { FeatureFlagsProvider } from "@/app/(protected)/dashboard/components/providers/feature-flags-provider";
import { ProductHeader } from "@/app/(protected)/dashboard/inventario/productos/[id]/components/product/product-header";
import { ProductHeaderSkeleton } from "@/app/(protected)/dashboard/inventario/productos/[id]/components/product/product-header-skeleton";
import { ProductInfoCard } from "@/app/(protected)/dashboard/inventario/productos/[id]/components/product/product-info-card";
import { ProductInfoCardSkeleton } from "@/app/(protected)/dashboard/inventario/productos/[id]/components/product/product-info-card-skeleton";
import { DataTableSkeleton } from "@/components/data-table/data-table-skeleton";
import { Shell } from "@/components/shell";
import { Routes } from "@/core/routes";
import { getSession } from "@/lib/dal";
import { getValidFilters } from "@/lib/data-table";
import { ProductSuppliersTable } from "@/models/product-suppliers/components/product-suppliers-table";
import { ProductSuppliersService } from "@/models/product-suppliers/mvc/service";
import { productSuppliersSearchParamsCache } from "@/models/product-suppliers/schemas";
import { ProductsService } from "@/models/products/mvc/service";
import { SearchParams } from "@/types";

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<SearchParams>;
};

export default function Page(props: Props) {
  return (
    <Shell>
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
    </Shell>
  );
}

async function ProductHeaderWrapper({ params }: Pick<Props, "params">) {
  const { id: productId } = await params;
  const session = await getSession();
  if (!session || !session.companyId) redirect(Routes.home.path);

  const product = await ProductsService.getById(productId, session.companyId);

  return <ProductHeader product={product} />;
}

async function ProductInfoCardWrapper({ params }: Pick<Props, "params">) {
  const { id: productId } = await params;
  const session = await getSession();
  if (!session || !session.companyId) redirect(Routes.home.path);

  const product = await ProductsService.getById(productId, session.companyId);

  return <ProductInfoCard product={product} />;
}

async function ProductSuppliersTableWrapper({ params, searchParams }: Props) {
  const { id: productId } = await params;
  const search = productSuppliersSearchParamsCache.parse(await searchParams);
  const validFilters = getValidFilters(search.filters);
  const session = await getSession();
  if (!session || !session.companyId) redirect(Routes.home.path);

  const promises = Promise.all([
    ProductSuppliersService.getByProduct(
      productId,
      { ...search, filters: validFilters },
      session.companyId
    ),
  ]);

  return <ProductSuppliersTable promises={promises} productId={productId} />;
}
