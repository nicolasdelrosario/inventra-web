import { notFound } from "next/navigation";
import { Suspense } from "react";

import { FeatureFlagsProvider } from "@/app/(protected)/dashboard/components/providers/feature-flags-provider";
import { MovementHeader } from "@/app/(protected)/dashboard/operaciones/movimientos/[id]/components/movement-header";
import { MovementHeaderSkeleton } from "@/app/(protected)/dashboard/operaciones/movimientos/[id]/components/movement-header-skeleton";
import { MovementInfoCard } from "@/app/(protected)/dashboard/operaciones/movimientos/[id]/components/movement-info-card";
import { MovementInfoCardSkeleton } from "@/app/(protected)/dashboard/operaciones/movimientos/[id]/components/movement-info-card-skeleton";
import { DataTableSkeleton } from "@/components/data-table/data-table-skeleton";
import { Shell } from "@/components/shell";
import { ServiceError } from "@/core/errors";
import { verifySession } from "@/lib/dal";
import { getValidFilters } from "@/lib/data-table";
import { Permission } from "@/lib/rbac/permissions";
import { hasPermission } from "@/lib/rbac/roles";
import { EntityAttachments } from "@/models/attachments/components/entity-attachments";
import { LotsService } from "@/models/lots/mvc/service";
import { MovementItemsTable } from "@/models/movement-items/components/movement-items-table";
import { MovementItemsService } from "@/models/movement-items/mvc/service";
import { movementItemsSearchParamsCache } from "@/models/movement-items/schemas";
import { MovementsService } from "@/models/movements/mvc/service";
import { ProductsService } from "@/models/products/mvc/service";
import { SearchParams } from "@/types";

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<SearchParams>;
};

export default function Page(props: Props) {
  return (
    <Shell className="min-w-0 px-4 pt-8 sm:px-6 sm:pt-10">
      <Suspense fallback={<MovementHeaderSkeleton />}>
        <MovementHeaderWrapper params={props.params} />
      </Suspense>
      <Suspense fallback={<MovementInfoCardSkeleton />}>
        <MovementInfoCardWrapper params={props.params} />
      </Suspense>
      <Suspense
        fallback={
          <DataTableSkeleton
            columnCount={7}
            filterCount={2}
            cellWidths={[
              "12rem",
              "12rem",
              "10rem",
              "10rem",
              "8rem",
              "8rem",
              "6rem",
            ]}
            shrinkZero
          />
        }
      >
        <FeatureFlagsProvider>
          <MovementItemsTableWrapper {...props} />
        </FeatureFlagsProvider>
      </Suspense>
    </Shell>
  );
}

async function MovementHeaderWrapper({ params }: Pick<Props, "params">) {
  const { id: movementId } = await params;
  const session = await verifySession(Permission.READ_MOVEMENT);
  const movement = await getMovementOrNotFound(movementId, session.companyId);
  return <MovementHeader movement={movement} />;
}

async function MovementInfoCardWrapper({ params }: Pick<Props, "params">) {
  const { id: movementId } = await params;
  const session = await verifySession(Permission.READ_MOVEMENT);
  const movement = await getMovementOrNotFound(movementId, session.companyId);
  const canWriteAttachments = hasPermission(session.role, Permission.CREATE_MOVEMENT);
  return (
    <>
      <MovementInfoCard movement={movement} />
      <EntityAttachments
        entityType="movement"
        entityId={movementId}
        canUpload={canWriteAttachments}
        canDelete={canWriteAttachments}
      />
    </>
  );
}

async function getMovementOrNotFound(movementId: string, companyId: string) {
  try {
    return await MovementsService.getById(movementId, companyId);
  } catch (error) {
    if (error instanceof ServiceError) notFound();
    throw error;
  }
}

async function MovementItemsTableWrapper({ params, searchParams }: Props) {
  const { id: movementId } = await params;
  const session = await verifySession(Permission.READ_MOVEMENT);
  const search = movementItemsSearchParamsCache.parse(await searchParams);
  const validFilters = getValidFilters(search.filters);

  const promises = Promise.all([
    MovementItemsService.getByMovement(
      movementId,
      { ...search, filters: validFilters },
      session.companyId
    ),
    ProductsService.get(session.companyId),
    LotsService.get(session.companyId),
  ]);

  return <MovementItemsTable promises={promises} movementId={movementId} />;
}
