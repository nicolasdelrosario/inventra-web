import {
  type ColumnFiltersState,
  getCoreRowModel,
  getFacetedRowModel,
  getFacetedUniqueValues,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  type PaginationState,
  type RowSelectionState,
  type SortingState,
  type TableOptions,
  type TableState,
  type Updater,
  useReactTable,
  type VisibilityState,
} from "@tanstack/react-table";
import {
  debounce,
  parseAsArrayOf,
  parseAsString,
  type SingleParser,
  type UseQueryStateOptions,
  useQueryStates,
} from "nuqs";
import * as React from "react";

import { useDataTableQuery } from "@/components/data-table/data-table-query-provider";
import { getLeafColumnDefinitions } from "@/lib/data-table";
import {
  getSortingStateParser,
  parseAsTablePage,
  parseAsTablePageSize,
} from "@/lib/parsers";
import type { ExtendedColumnSort, QueryKeys } from "@/types/data-table";

const PAGE_KEY = "page";
const PER_PAGE_KEY = "perPage";
const SORT_KEY = "sort";
const FILTERS_KEY = "filters";
const JOIN_OPERATOR_KEY = "joinOperator";
const ARRAY_SEPARATOR = ",";
const DEBOUNCE_MS = 300;
const THROTTLE_MS = 50;

interface UseDataTableProps<TData>
  extends
    Omit<
      TableOptions<TData>,
      | "state"
      | "pageCount"
      | "getCoreRowModel"
      | "manualFiltering"
      | "manualPagination"
      | "manualSorting"
    >,
    Required<Pick<TableOptions<TData>, "pageCount">> {
  initialState?: Omit<Partial<TableState>, "sorting"> & {
    sorting?: ExtendedColumnSort<TData>[];
  };
  queryKeys?: Partial<QueryKeys>;
  history?: "push" | "replace";
  debounceMs?: number;
  throttleMs?: number;
  clearOnDefault?: boolean;
  enableAdvancedFilter?: boolean;
  scroll?: boolean;
  shallow?: boolean;
  startTransition?: React.TransitionStartFunction;
}

export function useDataTable<TData>(props: UseDataTableProps<TData>) {
  const {
    columns,
    pageCount = -1,
    initialState,
    queryKeys,
    history = "replace",
    debounceMs = DEBOUNCE_MS,
    throttleMs = THROTTLE_MS,
    clearOnDefault = false,
    enableAdvancedFilter = false,
    scroll = false,
    shallow = true,
    startTransition: customTransition,
    ...tableProps
  } = props;
  const { startTransition: tableTransition, trackUpdate } = useDataTableQuery();
  const startTransition = customTransition ?? tableTransition;
  const pageKey = queryKeys?.page ?? PAGE_KEY;
  const perPageKey = queryKeys?.perPage ?? PER_PAGE_KEY;
  const sortKey = queryKeys?.sort ?? SORT_KEY;
  const filtersKey = queryKeys?.filters ?? FILTERS_KEY;
  const joinOperatorKey = queryKeys?.joinOperator ?? JOIN_OPERATOR_KEY;

  const queryStateOptions = React.useMemo<
    Omit<UseQueryStateOptions<string>, "parse">
  >(
    () => ({
      history,
      scroll,
      shallow,
      throttleMs,
      debounceMs,
      clearOnDefault,
      startTransition,
    }),
    [
      history,
      scroll,
      shallow,
      throttleMs,
      debounceMs,
      clearOnDefault,
      startTransition,
    ]
  );

  const [rowSelection, setRowSelection] = React.useState<RowSelectionState>(
    initialState?.rowSelection ?? {}
  );
  const [columnVisibility, setColumnVisibility] =
    React.useState<VisibilityState>(initialState?.columnVisibility ?? {});

  const leaves = React.useMemo(() => getLeafColumnDefinitions(columns), [columns]);
  const columnIds = React.useMemo(() => new Set(leaves.map(({ id }) => id)), [leaves]);

  const filterParsers = React.useMemo(() => {
    if (enableAdvancedFilter) return {};

    return leaves.reduce<
      Record<string, SingleParser<string> | SingleParser<string[]>>
    >((acc, { id, column }) => {
      if (!column.enableColumnFilter) return acc;

      if (
        column.meta?.options ||
        column.meta?.variant === "range" ||
        column.meta?.variant === "dateRange"
      ) {
        acc[id] = parseAsArrayOf(
          parseAsString,
          ARRAY_SEPARATOR
        );
      } else {
        acc[id] = parseAsString;
      }
      return acc;
    }, {});
  }, [leaves, enableAdvancedFilter]);

  const [query, setQuery] = useQueryStates(
    {
      ...filterParsers,
      page: parseAsTablePage,
      perPage: parseAsTablePageSize.withDefault(initialState?.pagination?.pageSize ?? 10),
      sort: getSortingStateParser<TData>(columnIds).withDefault(
        initialState?.sorting ?? []
      ),
    },
    {
      ...queryStateOptions,
      urlKeys: { ...queryKeys, page: pageKey, perPage: perPageKey, sort: sortKey },
    }
  );

  const { page, perPage, sort: sorting } = query;
  const pagination = React.useMemo<PaginationState>(
    () => ({ pageIndex: page - 1, pageSize: perPage }),
    [page, perPage]
  );

  const onPaginationChange = React.useCallback(
    (updaterOrValue: Updater<PaginationState>) => {
      const next = typeof updaterOrValue === "function"
        ? updaterOrValue(pagination)
        : updaterOrValue;
      trackUpdate(setQuery({ page: next.pageIndex + 1, perPage: next.pageSize }));
    },
    [pagination, setQuery, trackUpdate]
  );

  const onSortingChange = React.useCallback(
    (updaterOrValue: Updater<SortingState>) => {
      const next = typeof updaterOrValue === "function"
        ? updaterOrValue(sorting)
        : updaterOrValue;
      trackUpdate(setQuery({ sort: next as ExtendedColumnSort<TData>[], page: 1 }));
    },
    [setQuery, sorting, trackUpdate]
  );

  const columnFilters = React.useMemo<ColumnFiltersState>(
    () => Object.keys(filterParsers).flatMap((id) => {
      const value = query[id as keyof typeof query];
      return value == null ? [] : [{ id, value }];
    }),
    [filterParsers, query]
  );

  const onColumnFiltersChange = React.useCallback(
    (updaterOrValue: Updater<ColumnFiltersState>) => {
      if (enableAdvancedFilter) return;

      const next = typeof updaterOrValue === "function"
        ? updaterOrValue(columnFilters)
        : updaterOrValue;
      const filterUpdates = Object.fromEntries(Object.keys(filterParsers).map((id) => {
        const value = next.find((filter) => filter.id === id)?.value as string | string[] | undefined;
        return [id, value ?? null];
      }));
      trackUpdate(
        setQuery(
          { ...filterUpdates, page: 1 },
          shallow ? undefined : { limitUrlUpdates: debounce(debounceMs) }
        )
      );
    },
    [columnFilters, debounceMs, enableAdvancedFilter, filterParsers, setQuery, shallow, trackUpdate]
  );

  // eslint-disable-next-line react-hooks/incompatible-library
  const table = useReactTable({
    ...tableProps,
    columns,
    initialState,
    pageCount,
    state: {
      pagination,
      sorting,
      columnVisibility,
      rowSelection,
      columnFilters,
    },
    defaultColumn: {
      ...tableProps.defaultColumn,
      enableColumnFilter: false,
    },
    enableRowSelection: true,
    onRowSelectionChange: setRowSelection,
    onPaginationChange,
    onSortingChange,
    onColumnFiltersChange,
    onColumnVisibilityChange: setColumnVisibility,
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFacetedRowModel: getFacetedRowModel(),
    getFacetedUniqueValues: getFacetedUniqueValues(),
    manualPagination: true,
    manualSorting: true,
    manualFiltering: true,
    meta: {
      ...tableProps.meta,
      queryKeys: {
        ...queryKeys,
        page: pageKey,
        perPage: perPageKey,
        sort: sortKey,
        filters: filtersKey,
        joinOperator: joinOperatorKey,
      },
    },
  });

  return React.useMemo(
    () => ({ table, shallow, debounceMs, throttleMs }),
    [table, shallow, debounceMs, throttleMs]
  );
}
