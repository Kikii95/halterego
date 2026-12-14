import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import type { DB } from "@/db/client";

// Route d'import : session, consentement, aperçu (`?essai=1`) sans écriture, import réel, erreurs typées.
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
const { creerCompte, decompter } = await import("../helpers/compte-import");
const { jeuNormal } = await import("../unit/import-carnet-fabrique");

const URL_IMPORT = "http://localhost:3000/api/import/carnet";
const BD = () => testDb.db as DB;
let moi: string;
let sansConsentement: string;

const requete = (corps: unknown, essai = false) =>
  new Request(essai ? `${URL_IMPORT}?essai=1` : URL_IMPORT, { method: "POST", body: typeof corps === "string" ? corps : JSON.stringify(corps) });

beforeAll(async () => {
  moi = await creerCompte(BD(), "route@example.com");
  sansConsentement = await creerCompte(BD(), "route-sans@example.com", { consentement: false });
});
afterAll(async () => {
  await testDb.close();
});

describe("POST /api/import/carnet", () => {
  it("sans session : 401", async () => {
    testDb.session = null;
    expect((await POST(requete({ export: jeuNormal() }))).status).toBe(401);
  });

  it("sans consentement : 403 et rien d'écrit", async () => {
    testDb.session = sansConsentement;
    const reponse = await POST(requete({ export: jeuNormal() }));
    expect(reponse.status).toBe(403);
    expect((await decompter(BD(), sansConsentement)).seances).toBe(0);
  });

  it("?essai=1 : aperçu chiffré, rien d'écrit ; sans : import réel", async () => {
    testDb.session = moi;
    const apercu = await POST(requete({ export: jeuNormal() }, true));
    const corpsApercu = (await apercu.json()) as { ok: boolean; resultat: { essai: boolean; rapport: { comptes: { seances: number } } } };
    expect(apercu.status).toBe(200);
    expect(corpsApercu).toMatchObject({ ok: true, resultat: { essai: true } });
    expect((await decompter(BD(), moi)).seances).toBe(0);

    const reel = await POST(requete({ export: jeuNormal(), reprendreCible: true }));
    const corpsReel = (await reel.json()) as { resultat: { essai: boolean; crees: { seances: number } } };
    expect(reel.status).toBe(200);
    expect(corpsReel.resultat).toMatchObject({ essai: false, crees: { seances: corpsApercu.resultat.rapport.comptes.seances } });
    expect((await decompter(BD(), moi)).seances).toBe(corpsApercu.resultat.rapport.comptes.seances);
  });

  it("corps au-delà de la borne : 413 sans analyse, par content-length comme à la lecture", async () => {
    testDb.session = moi;
    const { IMPORT_CARNET } = await import("@/core/constants");
    const gros = " ".repeat(IMPORT_CARNET.TAILLE_MAX_OCTETS + 1);
    const parse = vi.spyOn(JSON, "parse");
    const annonce = new Request(URL_IMPORT, { method: "POST", body: gros, headers: { "content-length": String(gros.length) } });
    expect((await POST(annonce)).status).toBe(413);
    const sansEntete = new Request(URL_IMPORT, { method: "POST", body: new Blob([gros]).stream(), duplex: "half" } as RequestInit);
    expect((await POST(sansEntete)).status).toBe(413);
    expect(parse.mock.calls.some(([texte]) => typeof texte === "string" && texte.length > IMPORT_CARNET.TAILLE_MAX_OCTETS)).toBe(false);
    parse.mockRestore();
  });

  it("corps illisible ou enveloppe invalide : 400, jamais une trace", async () => {
    testDb.session = moi;
    expect((await POST(requete("{pas du json"))).status).toBe(400);
    const reponse = await POST(requete({ reprendreCible: true }));
    expect(reponse.status).toBe(400);
    expect(await reponse.json()).toMatchObject({ ok: false });
  });
});
