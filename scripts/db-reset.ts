import postgres from "postgres";

const DEFAULT_LOCAL_DSN = "postgresql://dev:devpass123@localhost:5432/halterego";

// Bases partagees jamais droppables (garde-fou anti-catastrophe).
const PROTECTED = new Set(["postgres", "devdb", "template0", "template1"]);

async function main(): Promise<void> {
  const dsn = process.env.DATABASE_URL ?? DEFAULT_LOCAL_DSN;
  if (/neon\.tech|neon\.build/.test(dsn) || process.env.VERCEL) {
    throw new Error("[db:reset] refus : cible prod/Neon detectee. Reset interdit.");
  }
  const url = new URL(dsn);
  const dbName = url.pathname.replace(/^\//, "");
  if (PROTECTED.has(dbName)) {
    throw new Error(`[db:reset] refus : base protegee "${dbName}".`);
  }

  const sql = postgres(dsn, { max: 1 });
  try {
    await sql.unsafe(`drop schema if exists public cascade`);
    await sql.unsafe(`drop schema if exists drizzle cascade`);
    await sql.unsafe(`create schema public`);
    console.log(`[db:reset] schema public reinitialise sur "${dbName}"`);
  } finally {
    await sql.end();
  }
}

main().catch((e) => {
  console.error("[db:reset] echec:", e);
  process.exit(1);
});
