import type { Table } from "@tanstack/react-table";
import { debounce, parseAsStringEnum, useQueryStates } from "nuqs";
import { useCallback } from "react";

import { useDataTableQuery } from "@/components/data-table/data-table-query-provider";
import { getFiltersStateParser, parseAsTablePage } from "@/lib/parsers";
import type { ExtendedColumnFilter, JoinOperator } from "@/types/data-table";

export function useAdvancedTableFilters<TData>(
  table: Table<TData>,
  columnIds: string[],
  {
    shallow,
    debounceMs,
    throttleMs,
  }: { shallow: boolean; debounceMs: number; throttleMs: number }
) {
  const keys = table.options.meta?.queryKeys;
  const { startTransition, trackUpdate } = useDataTableQuery();
  const [query, setQuery] = useQueryStates(
    {
      filters: getFiltersStateParser<TData>(columnIds).withDefault([]),
      joinOperator: parseAsStringEnum<JoinOperator>(["and", "or"]).withDefault(
        "and"
      ),
      page: parseAsTablePage,
    },
    {
      shallow,
      startTransition,
      throttleMs,
      urlKeys: {
        page: keys?.page,
        filters: keys?.filters,
        joinOperator: keys?.joinOperator,
      },
    }
  );

  type Filters = ExtendedColumnFilter<TData>[];
  const setFilters = useCallback(
    (next: Filters | ((previous: Filters) => Filters), delay = false) => {
      trackUpdate(
        setQuery(
          ({ filters }) => ({
            filters: typeof next === "function" ? next(filters) : next,
            page: 1,
          }),
          delay && !shallow
            ? { limitUrlUpdates: debounce(debounceMs) }
            : undefined
        )
      );
    },
    [debounceMs, setQuery, shallow, trackUpdate]
  );
  const setJoinOperator = useCallback(
    (joinOperator: JoinOperator) => {
      trackUpdate(setQuery({ joinOperator, page: 1 }));
    },
    [setQuery, trackUpdate]
  );
  const resetFilters = useCallback(() => {
    trackUpdate(setQuery({ filters: null, joinOperator: null, page: 1 }));
  }, [setQuery, trackUpdate]);

  return {
    filters: query.filters,
    joinOperator: query.joinOperator,
    setFilters,
    setJoinOperator,
    resetFilters,
  };
}
