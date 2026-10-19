import postgres from "postgres";

const DEFAULT_LOCAL_DSN = "postgresql://dev:devpass123@localhost:5432/halterego";

async function main(): Promise<void> {
  const dsn = process.env.DATABASE_URL ?? DEFAULT_LOCAL_DSN;
  const url = new URL(dsn);
  const dbName = url.pathname.replace(/^\//, "") || "halterego";

  const adminUrl = new URL(dsn);
  adminUrl.pathname = "/postgres";
  const sql = postgres(adminUrl.toString(), { max: 1 });
  try {
    const exists = await sql`select 1 from pg_database where datname = ${dbName}`;
    if (exists.length === 0) {
      await sql.unsafe(`create database "${dbName}"`);
      console.log(`[db:create] base "${dbName}" creee`);
    } else {
      console.log(`[db:create] base "${dbName}" deja presente`);
    }
  } finally {
    await sql.end();
  }
}

main().catch((e) => {
  console.error("[db:create] echec:", e);
  process.exit(1);
});
