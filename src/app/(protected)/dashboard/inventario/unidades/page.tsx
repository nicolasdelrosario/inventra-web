import { Suspense } from "react";

import { FeatureFlagsProvider } from "@/app/(protected)/dashboard/components/providers/feature-flags-provider";
import { DataTableSkeleton } from "@/components/data-table/data-table-skeleton";
import { Shell } from "@/components/shell";
import { verifySession } from "@/lib/dal";
import { getValidFilters } from "@/lib/data-table";
import { Permission } from "@/lib/rbac/permissions";
import { UnitsOfMeasureTable } from "@/models/units-of-measure/components/units-of-measure-table";
import { UnitsOfMeasureService } from "@/models/units-of-measure/mvc/service";
import { unitsOfMeasureSearchParamsCache } from "@/models/units-of-measure/schemas";
import { SearchParams } from "@/types";

type Props = {
  searchParams: Promise<SearchParams>;
};

export default function Page(props: Props) {
  return (
    <Shell className="min-w-0 px-4 pt-8 sm:px-6 sm:pt-10">
      <header className="border-b pb-7">
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Unidades de medida</h1>
      </header>
      <Suspense
        fallback={
          <DataTableSkeleton
            columnCount={6}
            filterCount={2}
            cellWidths={["10rem", "15rem", "15rem", "10rem", "6rem", "6rem"]}
            shrinkZero
          />
        }
      >
        <FeatureFlagsProvider>
          <UnitsOfMeasureTableWrapper {...props} />
        </FeatureFlagsProvider>
      </Suspense>
    </Shell>
  );
}

async function UnitsOfMeasureTableWrapper({ searchParams }: Props) {
  const search = unitsOfMeasureSearchParamsCache.parse(await searchParams);
  const validFilters = getValidFilters(search.filters);
  const session = await verifySession(Permission.READ_UNIT);

  const promises = Promise.all([
    UnitsOfMeasureService.getAll(
      {
        ...search,
        filters: validFilters,
      },
      session.companyId
    ),
  ]);

  return <UnitsOfMeasureTable promises={promises} />;
}
