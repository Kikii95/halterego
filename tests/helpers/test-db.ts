import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import type { DB } from "@/db/client";
import * as schema from "@/db/schema";

export interface TestDb {
  db: DB;
  close: () => Promise<void>;
}

// Postgres in-memory (pglite) : vrai PG (enums, index partiels, checks), zero reseau, isole.
export async function makeTestDb(): Promise<TestDb> {
  const client = new PGlite();
  const drizzleDb = drizzle(client, { schema });
  await migrate(drizzleDb, { migrationsFolder: "db/migrations" });
  return {
    db: drizzleDb as unknown as DB,
    close: async () => {
      await client.close();
    },
  };
}
