import { drizzle } from "drizzle-orm/node-postgres";

import { env } from "@/env.mjs";

export const db = drizzle(env.DATABASE_URL);

type ReadTransaction = Parameters<Parameters<typeof db.transaction>[0]>[0];

export function readSnapshot<T>(read: (tx: ReadTransaction) => Promise<T>) {
  return db.transaction(read, { isolationLevel: "repeatable read", accessMode: "read only" });
}
