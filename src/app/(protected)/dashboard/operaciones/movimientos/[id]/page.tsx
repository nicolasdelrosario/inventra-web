import { notFound } from "next/navigation";
import { Suspense } from "react";

import { FeatureFlagsProvider } from "@/app/(protected)/dashboard/components/providers/feature-flags-provider";
import { MovementHeader } from "@/app/(protected)/dashboard/operaciones/movimientos/[id]/components/movement-header";
import { MovementInfoCard } from "@/app/(protected)/dashboard/operaciones/movimientos/[id]/components/movement-info-card";
import { DataTableSkeleton } from "@/components/data-table/data-table-skeleton";
import { Shell } from "@/components/shell";
import { ServiceError } from "@/core/errors";
import { verifySession } from "@/lib/dal";
import { getValidFilters } from "@/lib/data-table";
import { Permission } from "@/lib/rbac/permissions";
import { hasPermission } from "@/lib/rbac/roles";
import { idParamsSchema } from "@/lib/schemas";
import { EntityAttachments } from "@/models/attachments/components/entity-attachments";
import { MovementItemsTable } from "@/models/movement-items/components/movement-items-table";
import { MovementItemsService } from "@/models/movement-items/mvc/service";
import { movementItemsSearchParamsCache } from "@/models/movement-items/schemas";
import { MovementsService } from "@/models/movements/mvc/service";
import { SearchParams } from "@/types";

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<SearchParams>;
};

export default async function Page({ params, searchParams }: Props) {
  const session = await verifySession(Permission.READ_MOVEMENT);
  const parsed = idParamsSchema.safeParse(await params);
  if (!parsed.success) notFound();
  const movement = await MovementsService.getSummaryById(parsed.data.id, session.companyId).catch((error: unknown) => {
    if (error instanceof ServiceError) notFound();
    throw error;
  });
  const canReadKardex = hasPermission(session.role, Permission.READ_KARDEX);

  return (
    <Shell className="min-w-0 px-4 pt-8 sm:px-6 sm:pt-10">
      <MovementHeader movement={movement} canReadKardex={canReadKardex} />
      <MovementInfoCard movement={movement} />
      <EntityAttachments entityType="movement" entityId={movement.id} />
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
          <MovementItemsTableWrapper
            movementId={movement.id}
            companyId={session.companyId}
            canReadKardex={canReadKardex}
            searchParams={searchParams}
          />
        </FeatureFlagsProvider>
      </Suspense>
    </Shell>
  );
}

async function MovementItemsTableWrapper({ movementId, companyId, canReadKardex, searchParams }: Pick<Props, "searchParams"> & {
  movementId: string;
  companyId: string;
  canReadKardex: boolean;
}) {
  const search = movementItemsSearchParamsCache.parse(await searchParams);
  const validFilters = getValidFilters(search.filters);

  const promises = Promise.all([
    MovementItemsService.getByMovement(
      movementId,
      { ...search, filters: validFilters },
      companyId,
      canReadKardex
    ),
    MovementItemsService.getFilterOptions(movementId, companyId),
  ]);

  return <MovementItemsTable promises={promises} movementId={movementId} canReadKardex={canReadKardex} />;
}
