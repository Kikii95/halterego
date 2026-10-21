import { drizzle, type PostgresJsDatabase } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";
import { DB as DB_CONST } from "@/core/constants";
import { LOCAL_DSN } from "@/core/settings";

// `prepare: false` + pool reduit sous serverless → compatible Neon pooled (pgbouncer).
// DB_POOL_MAX (local seulement) : 1 pour une base a session unique (PGlite servie en socket pour un essai).
const poolMax = Number(process.env.DB_POOL_MAX) || (process.env.VERCEL ? DB_CONST.MAX_CONNECTIONS_SERVERLESS : DB_CONST.MAX_CONNECTIONS_LOCAL);
const client = postgres(process.env.DATABASE_URL ?? LOCAL_DSN, {
  max: poolMax,
  prepare: false,
});

export const db = drizzle(client, { schema });

// Handle DB partage (app/scripts = postgres-js ; tests = pglite, compatible a l'execution).
export type DB = PostgresJsDatabase<typeof schema>;
