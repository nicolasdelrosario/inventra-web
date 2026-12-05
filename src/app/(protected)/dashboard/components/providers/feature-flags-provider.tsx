"use client";

import { parseAsStringEnum, useQueryStates } from "nuqs";
import * as React from "react";

import {
  DataTableQueryProvider,
  useDataTableQuery,
} from "@/components/data-table/data-table-query-provider";
import { TypographyMuted } from "@/components/typography";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { type FlagConfig, flagConfig } from "@/config/flag";
import { parseAsTablePage } from "@/lib/parsers";
import type { QueryKeys } from "@/types/data-table";

type FilterFlag = FlagConfig["featureFlags"][number]["value"];

interface FeatureFlagsContextValue {
  filterFlag: FilterFlag | null;
  enableAdvancedFilter: boolean;
}

const FeatureFlagsContext =
  React.createContext<FeatureFlagsContextValue | null>(null);

export function useFeatureFlags() {
  const context = React.useContext(FeatureFlagsContext);
  if (!context) {
    throw new Error(
      "useFeatureFlags must be used within a FeatureFlagsProvider"
    );
  }
  return context;
}

interface FeatureFlagsProviderProps {
  children: React.ReactNode;
  queryKeys?: Pick<QueryKeys, "page" | "filterFlag">;
}

export function FeatureFlagsProvider(props: FeatureFlagsProviderProps) {
  return (
    <DataTableQueryProvider>
      <TableFeatureFlags {...props} />
    </DataTableQueryProvider>
  );
}

function TableFeatureFlags({ children, queryKeys }: FeatureFlagsProviderProps) {
  const { startTransition, trackUpdate } = useDataTableQuery();
  const [{ filterFlag }, setQuery] = useQueryStates(
    {
      filterFlag: parseAsStringEnum(flagConfig.featureFlags.map((flag) => flag.value)),
      page: parseAsTablePage,
    },
    { shallow: false, startTransition, urlKeys: queryKeys }
  );

  const onFilterFlagChange = React.useCallback(
    (value: FilterFlag | "") => {
      trackUpdate(setQuery({ filterFlag: value || null, page: 1 }));
    },
    [setQuery, trackUpdate]
  );

  const contextValue = React.useMemo<FeatureFlagsContextValue>(
    () => ({
      filterFlag,
      enableAdvancedFilter:
        filterFlag === "advancedFilters" || filterFlag === "commandFilters",
    }),
    [filterFlag]
  );

  return (
    <FeatureFlagsContext.Provider value={contextValue}>
      <div className="w-full overflow-x-auto p-1">
        <ToggleGroup
          type="single"
          variant="outline"
          size="sm"
          value={filterFlag ?? ""}
          onValueChange={onFilterFlagChange}
          className="w-fit gap-0"
        >
          {flagConfig.featureFlags.map((flag) => (
            <Tooltip key={flag.value} delayDuration={700}>
              <ToggleGroupItem
                value={flag.value}
                className="px-3 text-xs whitespace-nowrap data-[state=on]:bg-accent/70 data-[state=on]:hover:bg-accent/90"
                asChild
              >
                <TooltipTrigger>
                  <flag.icon aria-hidden="true" className="hidden size-3.5 shrink-0 min-[360px]:block" />
                  {flag.label}
                </TooltipTrigger>
              </ToggleGroupItem>
              <TooltipContent
                align="start"
                side="bottom"
                sideOffset={6}
                className="flex flex-col gap-1.5 border bg-background py-2 font-semibold text-foreground [&>span]:hidden"
              >
                <div>{flag.tooltipTitle}</div>
                <TypographyMuted className="text-xs text-balance">
                  {flag.tooltipDescription}
                </TypographyMuted>
              </TooltipContent>
            </Tooltip>
          ))}
        </ToggleGroup>
      </div>
      {children}
    </FeatureFlagsContext.Provider>
  );
}
