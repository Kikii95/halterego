import { drizzle, type PostgresJsDatabase } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";
import { DB as DB_CONST } from "@/core/constants";
import { LOCAL_DSN } from "@/core/settings";

// `prepare: false` + pool reduit sous serverless → compatible Neon pooled (pgbouncer).
const client = postgres(process.env.DATABASE_URL ?? LOCAL_DSN, {
  max: process.env.VERCEL ? DB_CONST.MAX_CONNECTIONS_SERVERLESS : DB_CONST.MAX_CONNECTIONS_LOCAL,
  prepare: false,
});

export const db = drizzle(client, { schema });

// Handle DB partage (app/scripts = postgres-js ; tests = pglite, compatible a l'execution).
export type DB = PostgresJsDatabase<typeof schema>;
