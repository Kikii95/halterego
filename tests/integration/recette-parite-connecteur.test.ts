import { createHash } from "node:crypto";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { DB } from "@/db/client";

// Recette de parité, parcours 5 : le connecteur, appelé comme Claude l'appelle (JSON-RPC sur la route).
const testDb = vi.hoisted(() => ({ db: null as DB | null, close: async () => {} }));
vi.mock("@/db/client", async () => {
  const { makeTestDb } = await import("../helpers/test-db");
  const ctx = await makeTestDb();
  testDb.db = ctx.db;
  testDb.close = ctx.close;
  return { db: ctx.db };
});

const { POST } = await import("@/app/api/mcp/route");
const { accountRepository } = await import("@/lib/server/repositories/account.repo");
const { journalRepository } = await import("@/lib/server/repositories/journal.repo");
const { seanceRepository } = await import("@/lib/server/repositories/seance.repo");
const { setConsent } = await import("@/lib/server/services/consent.service");
const { ecrireProposition } = await import("@/lib/server/services/propositions.service");
const { uuidParCle } = await import("@/lib/server/services/connecteur-cle");
const { decalerJour } = await import("@/lib/nutrition");
const { MESSAGE_CONSENTEMENT_REQUIS, MESSAGE_CONSENTEMENT_SANTE_REQUIS, CONNECTEUR } = await import("@/core/constants");

const JETON = `hego_mcp_${"r".repeat(43)}`;
const EMPREINTE = createHash("sha256").update(JETON, "utf8").digest("hex");
const EMAIL = "recette-connecteur@example.com";
const HIER = decalerJour(new Date().toISOString().slice(0, 10), -1);
const MAINTENANT = () => new Date().toISOString();
const serie = (cleSeance: string, cleSerie: string, extra: Record<string, unknown> = {}) => ({
  cle_seance: cleSeance, cle_serie: cleSerie, programmeId: "full-body-3", jourId: "a", debutA: MAINTENANT(),
  exerciceId: "squat", position: 1, numero: 1, chargeKg: 60, reps: 8, faiteA: MAINTENANT(), ...extra,
});

let moi: string;
interface Reponse {
  texte: string;
  erreur: boolean;
}

async function rpc(corps: object): Promise<{ result?: { content: { text: string }[]; isError?: boolean; tools?: { name: string }[] }; error?: { message: string } }> {
  const reponse = await POST(
    new Request("http://localhost:3000/api/mcp", {
      method: "POST",
      headers: { "content-type": "application/json", accept: "application/json, text/event-stream", authorization: `Bearer ${JETON}` },
      body: JSON.stringify({ jsonrpc: "2.0", id: 1, ...corps }),
    }),
  );
  const brut = await reponse.text();
  const data = brut.split("\n").find((l) => l.startsWith("data:"));
  return JSON.parse(data ? data.slice("data:".length) : brut);
}

async function appeler(outil: string, args: Record<string, unknown> = {}): Promise<Reponse> {
  const corps = await rpc({ method: "tools/call", params: { name: outil, arguments: args } });
  if (corps.error) return { texte: corps.error.message, erreur: true };
  return { texte: corps.result?.content[0]?.text ?? "", erreur: corps.result?.isError === true };
}
const donnees = async (outil: string, args: Record<string, unknown> = {}): Promise<unknown> => {
  const r = await appeler(outil, args);
  expect(r.erreur, r.texte).toBe(false);
  return JSON.parse(r.texte);
};
const lignes = async () => (await journalRepository.lignesDuJour(moi, HIER, testDb.db as DB)).length;
const series = async (cle: string) => (await seanceRepository.seriesDeSeance(uuidParCle(moi, "seance", cle), moi, testDb.db as DB)).length;

beforeAll(async () => {
  vi.stubEnv("MCP_TOKEN_SHA256", EMPREINTE);
  vi.stubEnv("OWNER_EMAIL", EMAIL);
  moi = (await accountRepository.create({ email: EMAIL, passwordHash: "x" }, testDb.db as DB)).id;
  await setConsent(moi, "claude_connector", true);
  await setConsent(moi, "store_health_data", true);
});
afterAll(async () => {
  vi.unstubAllEnvs();
  await testDb.close();
});
beforeEach(() => {
  vi.spyOn(console, "info").mockImplementation(() => undefined);
  vi.spyOn(console, "warn").mockImplementation(() => undefined);
});

describe("recette 5 : connecteur", () => {
  it("aucun outil de suppression, d'annulation ou de restauration n'est listé", async () => {
    const { result } = await rpc({ method: "tools/list", params: {} });
    const noms = (result?.tools ?? []).map((t) => t.name);
    expect(noms.length).toBeGreaterThan(10);
    expect(noms.filter((n) => /supprim|effac|retir|delete|remove|annul|restaur/i.test(n))).toEqual([]);
  });

  it("noter et ajouter : la clé rejouée ne crée qu'un seul enregistrement, relu par lire_*", async () => {
    const repas = { cle: "r-1", jour: HIER, repas: "midi", nom: "Plat fictif", kcal: 640, proteinesG: 38 };
    expect(await donnees("ajouter_repas_libre", repas)).toMatchObject({ creee: true });
    expect(await donnees("ajouter_repas_libre", repas)).toMatchObject({ creee: false });
    expect(await lignes()).toBe(1);
    const journee = (await donnees("lire_journee", { jour: HIER })) as { lignes: { nom: string }[] };
    expect(journee.lignes.filter((l) => l.nom === "Plat fictif")).toHaveLength(1);

    await donnees("noter_pesee", { jour: HIER, poidsKg: 80.4 });
    await donnees("noter_pesee", { jour: HIER, poidsKg: 80.4 });
    expect(await donnees("lire_pesees", { du: HIER, au: HIER })).toEqual([{ jour: HIER, poidsKg: 80.4 }]);

    await donnees("noter_serie", serie("s-1", "s-1-1"));
    await donnees("noter_serie", serie("s-1", "s-1-1"));
    await donnees("noter_note_seance", { cle_seance: "s-1", texte: "Rien à signaler" });
    await donnees("terminer_seance", { cle_seance: "s-1", finA: MAINTENANT() });
    expect(await series("s-1")).toBe(1);
    const detail = (await donnees("lire_seance", { id: uuidParCle(moi, "seance", "s-1") })) as { notes: string };
    expect(detail.notes).toBe("Rien à signaler");
    const historique = (await donnees("lire_seances")) as { seances?: unknown[] } | unknown[];
    expect(JSON.stringify(historique)).toContain(uuidParCle(moi, "seance", "s-1"));
  });

  it("consentement du connecteur retiré : lecture et écriture refusées, rien d'écrit", async () => {
    await setConsent(moi, "claude_connector", false);
    const avant = await lignes();
    expect(await appeler("lire_journee", { jour: HIER })).toEqual({ texte: MESSAGE_CONSENTEMENT_REQUIS, erreur: true });
    const ecrit = await appeler("ajouter_repas_libre", { cle: "r-2", jour: HIER, repas: "soir", nom: "Refusé", kcal: 500, proteinesG: 30 });
    expect(ecrit).toEqual({ texte: MESSAGE_CONSENTEMENT_REQUIS, erreur: true });
    expect(await lignes()).toBe(avant);
  });

  it("consentement santé retiré, connecteur rétabli : refus avec le message de la santé", async () => {
    await setConsent(moi, "claude_connector", true);
    await setConsent(moi, "store_health_data", false);
    const avant = await lignes();
    expect(await appeler("lire_journee", { jour: HIER })).toEqual({ texte: MESSAGE_CONSENTEMENT_SANTE_REQUIS, erreur: true });
    const ecrit = await appeler("ajouter_repas_libre", { cle: "r-3", jour: HIER, repas: "soir", nom: "Refusé", kcal: 500, proteinesG: 30 });
    expect(ecrit).toEqual({ texte: MESSAGE_CONSENTEMENT_SANTE_REQUIS, erreur: true });
    expect(await lignes()).toBe(avant);
    await setConsent(moi, "store_health_data", true);
    expect((await appeler("lire_journee", { jour: HIER })).erreur).toBe(false);
  });

  it("la réponse est bornée : erreur « réduis la période » plutôt qu'une troncature, limite de 50 respectée", async () => {
    const gros = { blocs: [{ nom: "Gros", ex: Array.from({ length: 40 }, () => ({ n: "x".repeat(600) })) }] };
    for (let i = 0; i < 6; i += 1) await ecrireProposition(moi, { id: `gros-${i}`, titre: `Gros ${i}`, contenu: gros });
    const r = await appeler("lire_seances_a_proposer");
    expect(r.erreur).toBe(true);
    expect(r.texte).toContain("réduis la période");
    expect(r.texte.length).toBeLessThan(CONNECTEUR.REPONSE_MAX_CARACTERES);
    expect((await appeler("lire_seances", { limite: CONNECTEUR.LIMITE_MAX + 1 })).erreur).toBe(true);
  });

  it("sans jeton valide : 401, rien n'est lu", async () => {
    const reponse = await POST(new Request("http://localhost:3000/api/mcp", { method: "POST", headers: { "content-type": "application/json", accept: "application/json, text/event-stream" }, body: "{}" }));
    expect(reponse.status).toBe(401);
  });
});
