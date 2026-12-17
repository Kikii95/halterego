import { cp, mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

// Montée de la prod : base à l'état des migrations 0000-0004, données réalistes, puis les migrations 0005-0008
// en un seul migrate() (une transaction), comme le fait scripts/migrate-deploy.mjs au build.
const MIGRATIONS = "db/migrations";
const EN_PROD = 5;
const TOTAL = 9;
const COMPTE = "aaaaaaaa-aaaa-4aaa-8aaa-000000000001";
const SEANCE = "bbbbbbbb-bbbb-4bbb-8bbb-000000000001";
const LIGNE_CIQUAL = "cccccccc-cccc-4ccc-8ccc-000000000001";
const LIGNE_OFF = "cccccccc-cccc-4ccc-8ccc-000000000002";
const LIGNE_LIBRE = "cccccccc-cccc-4ccc-8ccc-000000000003";
const QUANTITE_LIBRE_G = 100;

let client: PGlite;
let dossierEnProd: string;
let avant: Record<string, number>;

const lire = async <T>(sql: string, params: unknown[] = []) =>
  (await client.query<T>(sql, params)).rows;
const migrer = async (dossier: string) => migrate(drizzle(client), { migrationsFolder: dossier });
const appliquees = async () =>
  (await lire<{ n: number }>("select count(*)::int n from drizzle.__drizzle_migrations"))[0]!.n;

async function compterTables(): Promise<Record<string, number>> {
  const tables = await lire<{ t: string }>(
    "select table_name t from information_schema.tables where table_schema = 'public' order by 1",
  );
  const comptes: Record<string, number> = {};
  for (const { t } of tables)
    comptes[t] = (await lire<{ n: number }>(`select count(*)::int n from "${t}"`))[0]!.n;
  return comptes;
}

async function dossierTronque(): Promise<string> {
  const dossier = await mkdtemp(path.join(tmpdir(), "migrations-prod-"));
  await mkdir(path.join(dossier, "meta"));
  const journal = JSON.parse(await readFile(path.join(MIGRATIONS, "meta/_journal.json"), "utf8"));
  const gardees = journal.entries.slice(0, EN_PROD);
  await writeFile(
    path.join(dossier, "meta/_journal.json"),
    JSON.stringify({ ...journal, entries: gardees }),
  );
  for (const { tag } of gardees)
    await cp(path.join(MIGRATIONS, `${tag}.sql`), path.join(dossier, `${tag}.sql`));
  return dossier;
}

async function peuplerLaProd(): Promise<void> {
  await client.query(
    "insert into user_account (id, email, display_name) values ($1, 'montee@example.test', 'Compte fictif')",
    [COMPTE],
  );
  await client.query(
    `insert into profil (account_id, sexe, naissance, taille_cm, poids_kg, activite, objectif)
     values ($1, 'homme', '1995-06-15', 178, 74.5, 'moderee', 'masse')`,
    [COMPTE],
  );
  await client.query(
    "insert into consent_record (account_id, purpose, granted, version) values ($1, 'store_health_data', true, 'v1')",
    [COMPTE],
  );
  await client.query("insert into programme_actif (account_id, programme_id) values ($1, 'ppl')", [
    COMPTE,
  ]);
  await client.query(
    "insert into seance (id, account_id, programme_id, jour_id, debut_a, fin_a) values ($1, $2, 'ppl', 'push', '2026-11-02T18:00Z', '2026-11-02T19:05Z')",
    [SEANCE, COMPTE],
  );
  for (const [n, charge, reps] of [
    [1, 60, 8],
    [2, 60, 7],
  ] as const) {
    await client.query(
      `insert into serie (id, seance_id, account_id, exercice_id, position, numero, charge_kg, reps, faite_a)
       values ($1, $2, $3, 'developpe-couche', 1, $4, $5, $6, '2026-11-02T18:10Z')`,
      [`dddddddd-dddd-4ddd-8ddd-00000000000${n}`, SEANCE, COMPTE, n, charge, reps],
    );
  }
  const repas = `insert into ligne_repas (id, account_id, jour, repas, source, ref, nom, quantite_g, kcal, proteines, glucides, lipides)
     values ($1, $2, '2026-11-02', 'midi', $3, $4, $5, $6, $7, $8, $9, $10)`;
  await client.query(repas, [
    LIGNE_CIQUAL,
    COMPTE,
    "ciqual",
    "20001",
    "Riz basmati cuit",
    200,
    260,
    5.4,
    56,
    0.6,
  ]);
  await client.query(repas, [
    LIGNE_OFF,
    COMPTE,
    "off",
    "3017620422003",
    "Pâte à tartiner",
    15,
    80,
    0.9,
    8.5,
    4.6,
  ]);
  await client.query(
    "insert into pesee (account_id, jour, poids_kg) values ($1, '2026-11-01', 74.5), ($1, '2026-11-08', 74.8)",
    [COMPTE],
  );
  await client.query(
    `insert into bilan (account_id, jour, tendance_kg, depense_retenue, kcal, proteines_g, lipides_g, glucides_g, etapes, explication)
     values ($1, '2026-11-08', 74.7, 2700, 2900, 130, 80, 380, '["a"]', '{"texte":"b"}')`,
    [COMPTE],
  );
}

beforeAll(async () => {
  client = new PGlite();
  dossierEnProd = await dossierTronque();
  await migrer(dossierEnProd);
  await peuplerLaProd();
  avant = await compterTables();
});
afterAll(async () => {
  await client.close();
  await rm(dossierEnProd, { recursive: true, force: true });
});

describe("montée de la prod (0004 vers 0008)", () => {
  it("part bien de l'état de la prod, sans les objets de la parité", async () => {
    expect(await appliquees()).toBe(EN_PROD);
    expect(avant).toMatchObject({
      user_account: 1,
      serie: 2,
      ligne_repas: 2,
      pesee: 2,
      bilan: 1,
      consent_record: 1,
    });
    expect(avant).not.toHaveProperty("seance_a_proposer");
  });

  it("applique 0005 à 0008 en un seul migrate sans erreur, lignes d'avant intactes", async () => {
    await migrer(MIGRATIONS);
    expect(await appliquees()).toBe(TOTAL);
    const apres = await compterTables();
    expect(apres).toMatchObject(avant);
    expect(apres).toHaveProperty("seance_a_proposer");

    const [ligne] = await lire<Record<string, unknown>>("select * from ligne_repas where id = $1", [
      LIGNE_OFF,
    ]);
    expect(ligne).toMatchObject({
      nom: "Pâte à tartiner",
      source: "off",
      quantite_g: 15,
      glucides: 8.5,
      lipides: 4.6,
    });
    const [prof] = await lire<Record<string, unknown>>(
      "select * from profil where account_id = $1",
      [COMPTE],
    );
    expect(prof).toMatchObject({ taille_cm: 178, poids_kg: 74.5, objectif: "masse" });
    const series = await lire<{ reps: number }>("select reps from serie order by numero");
    expect(series.map((s) => s.reps)).toEqual([8, 7]);
    const [bilan] = await lire<Record<string, unknown>>(
      "select * from bilan where account_id = $1",
      [COMPTE],
    );
    expect(bilan).toMatchObject({ kcal: 2900, proteines_g: 130, etapes: ["a"] });
  });

  it("laisse nulles les colonnes ajoutées aux lignes existantes", async () => {
    const [prof] = await lire<Record<string, unknown>>(
      "select * from profil where account_id = $1",
      [COMPTE],
    );
    expect(prof).toMatchObject({
      kcal_manuelle: null,
      proteines_manuelles_g: null,
      bonus_seance_kcal: null,
      tour_bras_cm: null,
    });
    const [seance] = await lire<Record<string, unknown>>("select * from seance where id = $1", [
      SEANCE,
    ]);
    expect(seance).toMatchObject({ notes: null, maison: false });
  });

  it("accepte ensuite une ligne libre de 100 g et refuse un autre poids", async () => {
    const libre = (id: string, quantite: number) =>
      client.query(
        `insert into ligne_repas (id, account_id, jour, repas, source, ref, nom, quantite_g, kcal, proteines)
         values ($1, $2, '2026-11-03', 'soir', 'libre', 'libre', 'Restaurant', $3, 700, 35)`,
        [id, COMPTE, quantite],
      );
    await libre(LIGNE_LIBRE, QUANTITE_LIBRE_G);
    const [l] = await lire<Record<string, unknown>>("select * from ligne_repas where id = $1", [
      LIGNE_LIBRE,
    ]);
    expect(l).toMatchObject({ source: "libre", glucides: null, lipides: null });
    await expect(libre("cccccccc-cccc-4ccc-8ccc-000000000004", 150)).rejects.toThrow();
  });

  it("accepte ensuite la finalité claude_connector", async () => {
    await client.query(
      "insert into consent_record (account_id, purpose, granted, version) values ($1, 'claude_connector', true, 'v1')",
      [COMPTE],
    );
    const rows = await lire<{ purpose: string }>(
      "select purpose from consent_record where account_id = $1 order by purpose",
      [COMPTE],
    );
    expect(rows.map((r) => r.purpose).sort()).toEqual(["claude_connector", "store_health_data"]);
  });

  it("ne rejoue rien au second migrate", async () => {
    const avantRejeu = await compterTables();
    await migrer(MIGRATIONS);
    expect(await appliquees()).toBe(TOTAL);
    expect(await compterTables()).toEqual(avantRejeu);
  });
});
