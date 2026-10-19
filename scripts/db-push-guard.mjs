// Bloque `drizzle-kit push` quand une cible Neon/prod est detectee.
// Override explicite : ALLOW_PROD_PUSH=1 (a n'utiliser jamais en prod).
import { execSync } from "node:child_process";

const dsn = process.env.DATABASE_URL ?? "";
const isProd = /neon\.tech|neon\.build/.test(dsn) || Boolean(process.env.VERCEL);

if (isProd && process.env.ALLOW_PROD_PUSH !== "1") {
  console.error(
    "[db:push] refus : cible prod/Neon. `push` interdit en prod — utiliser `db:migrate`.",
  );
  process.exit(1);
}

execSync("drizzle-kit push", { stdio: "inherit" });
