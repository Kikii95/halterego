import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import type { DB } from "@/db/client";

// Recette de parité, parcours 1 : l'import du carnet tel que Killian le vit, par la route puis relu par les services.
const testDb = vi.hoisted(() => ({ db: null as DB | null, close: async () => {}, session: null as string | null }));
vi.mock("@/db/client", async () => {
  const { makeTestDb } = await import("../helpers/test-db");
  const ctx = await makeTestDb();
  testDb.db = ctx.db;
  testDb.close = ctx.close;
  return { db: ctx.db };
});
vi.mock("@/lib/auth", () => ({ auth: async () => (testDb.session ? { user: { id: testDb.session } } : null) }));

const { POST } = await import("@/app/api/import/carnet/route");
const { IMPORT_CARNET } = await import("@/core/constants");
const { getHistoriquePage } = await import("@/lib/server/services/seance.service");
const { listerStockParCategorie } = await import("@/lib/server/services/stock.service");
const { programmesDuCompte } = await import("@/lib/server/services/programmes.service");
const { listerPropositions } = await import("@/lib/server/services/propositions.service");
const { creerCompte, decompter } = await import("../helpers/compte-import");
const { jeuNormal } = await import("../unit/import-carnet-fabrique");

const URL_IMPORT = "http://localhost:3000/api/import/carnet";
const BD = () => testDb.db as DB;
const requete = (corps: unknown, essai = false) =>
  new Request(essai ? `${URL_IMPORT}?essai=1` : URL_IMPORT, { method: "POST", body: JSON.stringify(corps) });

interface Comptes {
  [cle: string]: number;
}
interface Corps {
  ok: boolean;
  resultat: { essai: boolean; rapport: { comptes: Comptes }; crees: Comptes; existants: Comptes };
}

let moi: string;
let sansConsentement: string;
let apercu: Corps;

beforeAll(async () => {
  moi = await creerCompte(BD(), "recette-import@example.com");
  sansConsentement = await creerCompte(BD(), "recette-import-sans@example.com", { consentement: false });
});
afterAll(async () => {
  await testDb.close();
});

describe("recette 1 : import du carnet", () => {
  it("l'aperçu chiffre l'export sans rien écrire", async () => {
    testDb.session = moi;
    const reponse = await POST(requete({ export: jeuNormal() }, true));
    apercu = (await reponse.json()) as Corps;
    expect(reponse.status).toBe(200);
    expect(apercu.resultat.essai).toBe(true);
    expect(apercu.resultat.rapport.comptes).toMatchObject({ seances: 7, repas: 80, stock: 12, pesees: 21 });
    expect(Object.values(await decompter(BD(), moi)).every((n) => n === 0)).toBe(true);
  });

  it("l'import écrit exactement ce que l'aperçu annonçait, et les services le relisent", async () => {
    const reponse = await POST(requete({ export: jeuNormal() }));
    const corps = (await reponse.json()) as Corps;
    expect(reponse.status).toBe(200);
    expect(corps.resultat.crees).toEqual(apercu.resultat.rapport.comptes);
    const { comptes } = apercu.resultat.rapport;
    expect(await decompter(BD(), moi)).toMatchObject({ seances: comptes.seances, series: comptes.series, repas: comptes.repas, stock: comptes.stock, pesees: comptes.pesees });
    const historique = await getHistoriquePage(moi, { limite: 50 });
    expect(historique.seances).toHaveLength(comptes.seances ?? -1);
    expect((await listerStockParCategorie(moi)).flatMap((g) => g.produits)).toHaveLength(comptes.stock ?? -1);
    expect((await programmesDuCompte(moi)).some((p) => p.id.startsWith("carnet-") || p.id.startsWith("perso-"))).toBe(true);
    expect((await listerPropositions(moi)).fiches).toHaveLength(comptes.seancesAProposer ?? -1);
  });

  it("le second import identique n'ajoute aucune ligne", async () => {
    const avant = await decompter(BD(), moi);
    const reponse = await POST(requete({ export: jeuNormal() }));
    const corps = (await reponse.json()) as Corps;
    expect(Object.values(corps.resultat.crees).every((n) => n === 0)).toBe(true);
    expect(await decompter(BD(), moi)).toEqual(avant);
  });

  it("sans consentement santé : refusé (403), rien d'écrit, aperçu compris", async () => {
    testDb.session = sansConsentement;
    expect((await POST(requete({ export: jeuNormal() }))).status).toBe(403);
    expect((await POST(requete({ export: jeuNormal() }, true))).status).toBe(403);
    expect(Object.values(await decompter(BD(), sansConsentement)).every((n) => n === 0)).toBe(true);
  });

  it("corps trop gros : 413, annoncé par l'en-tête ou lu en flux", async () => {
    testDb.session = moi;
    const gros = " ".repeat(IMPORT_CARNET.TAILLE_MAX_OCTETS + 1);
    const annonce = new Request(URL_IMPORT, { method: "POST", body: gros, headers: { "content-length": String(gros.length) } });
    expect((await POST(annonce)).status).toBe(413);
    const flux = new Request(URL_IMPORT, { method: "POST", body: new Blob([gros]).stream(), duplex: "half" } as RequestInit);
    expect((await POST(flux)).status).toBe(413);
  });

  it("un export sans séance n'efface rien : le compte garde ses données", async () => {
    const avant = await decompter(BD(), moi);
    await POST(requete({ export: {} }));
    expect(await decompter(BD(), moi)).toEqual(avant);
  });
});
