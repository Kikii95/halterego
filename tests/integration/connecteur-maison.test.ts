import { createHash } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import type { DB } from "@/db/client";

// Version maison par le connecteur : outil d'écriture rejouable, lieu rendu par les lectures, liste des 22 outils.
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
const { setConsent } = await import("@/lib/server/services/consent.service");

const JETON = `hego_mcp_${"m".repeat(43)}`;
const EMPREINTE = createHash("sha256").update(JETON, "utf8").digest("hex");
const EMAIL = "maison-connecteur@example.com";
const NB_OUTILS = 22;
const creneau = { exerciceId: "developpe-couche", series: 3, repsMin: 6, repsMax: 10 };
const pompes = { exerciceId: "pompes", series: 3, repsMin: 8, repsMax: 15 };
const programme = { id: "perso-maison-mcp", nom: "Maison", description: "", seancesParSemaine: 1, jours: [{ jourId: "j", nom: "Jour", creneaux: [creneau] }] };
const versionMaison = { programmeId: programme.id, jourId: "j", creneaux: [pompes] };
const maintenant = () => new Date().toISOString();

interface Corps {
  result?: { content: { text: string }[]; isError?: boolean; tools: { name: string }[] };
  error?: { message: string };
}

async function rpc(corps: object): Promise<Corps> {
  const headers = { "content-type": "application/json", accept: "application/json, text/event-stream", authorization: `Bearer ${JETON}` };
  const r = await POST(new Request("http://localhost:3000/api/mcp", { method: "POST", headers, body: JSON.stringify({ jsonrpc: "2.0", id: 1, ...corps }) }));
  const brut = await r.text();
  const data = brut.split("\n").find((l) => l.startsWith("data:"));
  return JSON.parse(data ? data.slice("data:".length) : brut) as Corps;
}

async function appeler(outil: string, args: object = {}): Promise<{ texte: string; erreur: boolean }> {
  const corps = await rpc({ method: "tools/call", params: { name: outil, arguments: args } });
  return { texte: corps.result?.content[0]?.text ?? corps.error?.message ?? "", erreur: corps.result?.isError === true || corps.error !== undefined };
}

interface Donnees {
  seances: { maison: boolean }[];
  [cle: string]: unknown;
}

const donnees = async (outil: string, args: object = {}): Promise<Donnees> => {
  const r = await appeler(outil, args);
  expect(r.erreur, r.texte).toBe(false);
  return JSON.parse(r.texte) as Donnees;
};

beforeAll(async () => {
  vi.stubEnv("MCP_TOKEN_SHA256", EMPREINTE);
  vi.stubEnv("OWNER_EMAIL", EMAIL);
  const moi = (await accountRepository.create({ email: EMAIL, passwordHash: "x" }, testDb.db as DB)).id;
  await setConsent(moi, "claude_connector", true);
  await setConsent(moi, "store_health_data", true);
  await donnees("ecrire_programme", programme);
});

afterAll(async () => {
  vi.unstubAllEnvs();
  await testDb.close();
});

describe("connecteur : version maison", () => {
  it("expose 22 outils, dont ecrire_version_maison", async () => {
    const noms = ((await rpc({ method: "tools/list", params: {} })).result?.tools ?? []).map((t) => t.name);
    expect(noms).toHaveLength(NB_OUTILS);
    expect(noms).toContain("ecrire_version_maison");
  });

  it("pose, rejoue sans changement, et lire_programmes rend la version maison par journée", async () => {
    expect(await donnees("ecrire_version_maison", versionMaison)).toEqual({ programmeId: programme.id, jourId: "j", creneaux: 1, remplacee: false });
    expect(await donnees("ecrire_version_maison", versionMaison)).toMatchObject({ remplacee: true });
    const lus = (await donnees("lire_programmes")) as unknown as { id: string; jours: { maison: { exerciceId: string }[] }[] }[];
    const jour = lus.find((p) => p.id === programme.id)?.jours[0];
    expect(jour?.maison.map((c) => c.exerciceId)).toEqual(["pompes"]);
  });

  it("refuse un programme du code, une journée absente, un exercice inconnu", async () => {
    expect((await appeler("ecrire_version_maison", { ...versionMaison, programmeId: "full-body-3", jourId: "a" })).erreur).toBe(true);
    expect((await appeler("ecrire_version_maison", { ...versionMaison, jourId: "nulle" })).erreur).toBe(true);
    expect((await appeler("ecrire_version_maison", { ...versionMaison, creneaux: [{ ...pompes, exerciceId: "perso-fantome" }] })).erreur).toBe(true);
  });

  it("noter_serie avec maison : lire_seances et lire_etat_seance rendent le lieu", async () => {
    const serie = { cle_seance: "s-maison", cle_serie: "r-1", programmeId: programme.id, jourId: "j", debutA: maintenant(), maison: true, exerciceId: "pompes", position: 0, numero: 1, chargeKg: 0, reps: 12, faiteA: maintenant() };
    await donnees("noter_serie", serie);
    expect((await donnees("lire_seances")).seances[0]).toMatchObject({ maison: true });
    await donnees("choisir_programme", { programmeId: programme.id });
    expect(await donnees("lire_etat_seance")).toMatchObject({ maison: true, exercicesMaison: [{ exerciceId: "pompes" }] });
  });

  it("noter_serie maison sur une journée sans version maison est refusé", async () => {
    const serie = { cle_seance: "s-refus", cle_serie: "r-2", programmeId: "full-body-3", jourId: "a", debutA: maintenant(), maison: true, exerciceId: "squat", position: 0, numero: 1, chargeKg: 60, reps: 8, faiteA: maintenant() };
    expect((await appeler("noter_serie", serie)).erreur).toBe(true);
  });
});
