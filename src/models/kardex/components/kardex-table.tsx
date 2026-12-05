"use client";

import { use, useMemo } from "react";

import { useFeatureFlags } from "@/app/(protected)/dashboard/components/providers/feature-flags-provider";
import { DataTable } from "@/components/data-table/data-table";
import { DataTableAdvancedToolbar } from "@/components/data-table/data-table-advanced-toolbar";
import { DataTableFilterList } from "@/components/data-table/data-table-filter-list";
import { DataTableFilterMenu } from "@/components/data-table/data-table-filter-menu";
import { DataTableSortList } from "@/components/data-table/data-table-sort-list";
import { DataTableToolbar } from "@/components/data-table/data-table-toolbar";
import { TableExportActions } from "@/components/data-table/table-export-actions";
import { useDataTable } from "@/hooks/use-data-table";
import { getKardexTableColumns } from "@/models/kardex/components/kardex-table-columns";
import { KardexService } from "@/models/kardex/mvc/service";
import { kardexDefaultSort } from "@/models/kardex/schemas";
import type { ProductsService } from "@/models/products/mvc/service";
import type { WarehousesService } from "@/models/warehouses/mvc/service";

type Kardex = Awaited<ReturnType<typeof KardexService.getAll>>;
type Warehouses = Awaited<ReturnType<typeof WarehousesService.getFilterOptions>>;
type Products = Awaited<ReturnType<typeof ProductsService.getFilterOptions>>;

type Props = {
  promises: Promise<[Kardex, Warehouses, Products]>;
  canReadMovement: boolean;
};

export function KardexTable({ promises, canReadMovement }: Props) {
  const { enableAdvancedFilter, filterFlag } = useFeatureFlags();

  const [{ data, pageCount }, warehouses, products] = use(promises);

  const columns = useMemo(
    () =>
      getKardexTableColumns({
        warehouses,
        products,
        canReadMovement,
      }),
    [warehouses, products, canReadMovement]
  );

  const { table, shallow, debounceMs, throttleMs } = useDataTable({
    data,
    columns,
    pageCount,
    enableAdvancedFilter,

    initialState: {
      sorting: kardexDefaultSort,
    },

    getRowId: (row) => row.id,

    shallow: false,
    clearOnDefault: false,
  });

  return (
    <DataTable label="Kardex" table={table}>
      {enableAdvancedFilter ? (
        <DataTableAdvancedToolbar table={table}>
          <TableExportActions table={table} resource="kardex" filename="kardex" />
          <DataTableSortList table={table} align="start" />

          {filterFlag === "advancedFilters" ? (
            <DataTableFilterList
              table={table}
              shallow={shallow}
              debounceMs={debounceMs}
              throttleMs={throttleMs}
              align="start"
            />
          ) : (
            <DataTableFilterMenu
              table={table}
              shallow={shallow}
              debounceMs={debounceMs}
              throttleMs={throttleMs}
            />
          )}
        </DataTableAdvancedToolbar>
      ) : (
        <DataTableToolbar table={table}>
          <TableExportActions table={table} resource="kardex" filename="kardex" />
          <DataTableSortList table={table} align="end" />
        </DataTableToolbar>
      )}
    </DataTable>
  );
}
