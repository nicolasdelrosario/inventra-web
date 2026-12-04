import { createSearchParamsCache, type ParserMap } from "nuqs/server";

export function createScopedTableSearch<Parsers extends ParserMap>(
  scope: string,
  parsers: Parsers
) {
  const queryKeys = Object.fromEntries(
    Object.keys(parsers).map((key) => [key, `${scope}.${key}`])
  ) as Record<keyof Parsers, string>;

  return {
    cache: createSearchParamsCache(parsers, { urlKeys: queryKeys }),
    queryKeys,
  };
}
