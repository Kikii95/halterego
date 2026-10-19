// Migrations de la base de prod, appliquees par Vercel juste avant le build de production (ADR-0003).
// Seul ce build voit les variables Neon (marquees « Sensitive », illisibles ailleurs) : aucun secret ne circule.
// Previews et builds locaux ne migrent rien. Migrations additives uniquement ; filet : PITR de Neon.
import { drizzle } from "drizzle-orm/postgres-js";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import postgres from "postgres";
import { migrationsDestructives } from "./migrations-additives.mjs";

const MIGRATIONS = "./db/migrations";
const SETUP_TTL_MS = 7 * 24 * 60 * 60 * 1000;

/**
 * Compte du proprietaire (ADR-0002) : cree avec l'empreinte (sha256) d'un jeton de premiere connexion genere sur
 * le PC (`pnpm owner:setup`). Tant que le mot de passe n'est pas pose, une nouvelle empreinte renouvelle le lien.
 * Sans OWNER_EMAIL ou OWNER_SETUP_HASH, rien ne se passe.
 */
async function bootstrapOwner(sql) {
  const email = process.env.OWNER_EMAIL?.trim().toLowerCase();
  const hash = process.env.OWNER_SETUP_HASH?.trim();
  if (!email || !hash) return;
  const expires = new Date(Date.now() + SETUP_TTL_MS).toISOString();
  const [existing] = await sql`select id, password_hash, setup_token_hash from user_account where lower(email) = ${email}`;
  if (!existing) {
    const [{ n }] = await sql`select count(*)::int as n from user_account`;
    if (n > 0) return; // application mono-utilisateur : jamais de second compte
    await sql`insert into user_account (email, setup_token_hash, setup_expires_at) values (${email}, ${hash}, ${expires}::timestamptz)`;
    console.log("compte du propriétaire créé, en attente de sa première connexion");
    return;
  }
  if (existing.password_hash === null && existing.setup_token_hash !== hash) {
    await sql`update user_account set setup_token_hash = ${hash}, setup_expires_at = ${expires}::timestamptz where id = ${existing.id}`;
    console.log("lien de première connexion renouvelé");
  }
}

if (process.env.VERCEL_ENV !== "production") {
  console.log("migrations : ignorées hors du build de production");
  process.exit(0);
}

const url = process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL;
if (!url) {
  console.error("migrations : aucune base configurée pour la production");
  process.exit(1);
}

const fautes = await migrationsDestructives(MIGRATIONS);
if (fautes.length) {
  console.error(`migrations : refusées, elles feraient perdre des données\n${fautes.join("\n")}`);
  process.exit(1);
}

const client = postgres(url, { max: 1, prepare: false });
try {
  await migrate(drizzle(client), { migrationsFolder: MIGRATIONS });
  console.log("migrations : base à jour");
  await bootstrapOwner(client);
} finally {
  await client.end();
}
