/**
 * @see https://gist.github.com/rphlmr/0d1722a794ed5a16da0fdf6652902b15
 */

import { type AnyColumn, sql } from "drizzle-orm";
import { pgTableCreator } from "drizzle-orm/pg-core";

import { DATABASE_PREFIX } from "@/core/constants";

/**
 * Allows a single database instance for multiple projects.
 * @see https://orm.drizzle.team/docs/goodies#multi-project-schema
 */
export const pgTable = pgTableCreator((name) => `${DATABASE_PREFIX}_${name}`);

export function decodeIntegerTotal(value: string): number | string {
  const total = Number(value);
  return Number.isSafeInteger(total) ? total : value;
}

export function isForeignKeyViolation(error: unknown): boolean {
  let cause = error;
  while (typeof cause === "object" && cause !== null) {
    if ("code" in cause && (cause.code === "23503" || cause.code === "23001")) return true;
    cause = "cause" in cause ? cause.cause : null;
  }
  return false;
}

export function getUniqueViolationConstraint(error: unknown): string | undefined {
  let cause = error;
  while (typeof cause === "object" && cause !== null) {
    if (
      "code" in cause && cause.code === "23505" &&
      "constraint" in cause && typeof cause.constraint === "string"
    ) {
      return cause.constraint;
    }
    cause = "cause" in cause ? cause.cause : undefined;
  }
}

export function takeFirstOrNull<TData>(data: TData[]) {
  return data[0] ?? null;
}

export function takeFirstOrThrow<TData>(data: TData[], errorMessage?: string) {
  const first = takeFirstOrNull(data);

  if (!first) {
    throw new Error(errorMessage ?? "Item not found");
  }

  return first;
}

export function isEmpty<TColumn extends AnyColumn>(column: TColumn) {
  return sql<boolean>`
    case
      when ${column} is null then true
      when ${column} = '' then true
      when ${column}::text = '[]' then true
      when ${column}::text = '{}' then true
      else false
    end
  `;
}
