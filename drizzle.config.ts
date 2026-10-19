import { defineConfig } from "drizzle-kit";
import { config } from "dotenv";

config({ path: ".env.local" });
config({ path: ".env" });

// Repli local zero-config (identifiants dev non secrets, conteneur partage dev_postgres).
const DEFAULT_LOCAL_DSN = "postgresql://dev:devpass123@localhost:5432/halterego";

export default defineConfig({
  schema: "./db/schema/index.ts",
  out: "./db/migrations",
  dialect: "postgresql",
  dbCredentials: {
    url: process.env.DATABASE_URL ?? DEFAULT_LOCAL_DSN,
  },
  verbose: true,
  strict: true,
});
