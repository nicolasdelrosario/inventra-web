import type { Table } from "@tanstack/react-table";
import { debounce, parseAsStringEnum, useQueryStates } from "nuqs";
import { useCallback } from "react";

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
      void setQuery(
        ({ filters }) => ({
          filters: typeof next === "function" ? next(filters) : next,
          page: 1,
        }),
        delay && !shallow
          ? { limitUrlUpdates: debounce(debounceMs) }
          : undefined
      );
    },
    [debounceMs, setQuery, shallow]
  );
  const setJoinOperator = useCallback(
    (joinOperator: JoinOperator) => {
      void setQuery({ joinOperator, page: 1 });
    },
    [setQuery]
  );
  const resetFilters = useCallback(() => {
    void setQuery({ filters: null, joinOperator: null, page: 1 });
  }, [setQuery]);

  return {
    filters: query.filters,
    joinOperator: query.joinOperator,
    setFilters,
    setJoinOperator,
    resetFilters,
  };
}
