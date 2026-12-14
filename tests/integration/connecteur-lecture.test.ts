import { createHash } from "node:crypto";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { DB } from "@/db/client";

// Outils de lecture du connecteur (ADR-0004 § 4) appelés par la route, sur un vrai Postgres en mémoire.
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
const { profilRepository } = await import("@/lib/server/repositories/profil.repo");
const { seanceRepository } = await import("@/lib/server/repositories/seance.repo");
const { setConsent } = await import("@/lib/server/services/consent.service");
const { creerAlimentPerso } = await import("@/lib/server/services/aliments.service");
const { ecrireProgrammePerso } = await import("@/lib/server/services/programmes.service");
const { ecrireProposition } = await import("@/lib/server/services/propositions.service");
const { decalerJour } = await import("@/lib/nutrition");
const { MESSAGE_CONSENTEMENT_REQUIS } = await import("@/core/constants");

const JETON = `hego_mcp_${"l".repeat(43)}`;
const EMPREINTE = createHash("sha256").update(JETON, "utf8").digest("hex");
const EMAIL_MOI = "lecture-moi@example.com";
const OUTILS_LECTURE = [
  "lire_journee", "lire_etat_seance", "lire_seances", "lire_seance", "lire_bilan",
  "lire_pesees", "chercher_aliment", "lire_programmes", "lire_seances_a_proposer", "lire_seance_a_proposer",
];

const AUJOURDHUI = new Date().toISOString().slice(0, 10);
const HIER = decalerJour(AUJOURDHUI, -1);
const idSeance = (n: number) => `dddddddd-dddd-4ddd-8ddd-${String(n).padStart(12, "0")}`;
const bloc = { nom: "Séance", ex: [{ n: "Squat", series: "3 × 8-12" }] };
const creneau = { exerciceId: "developpe-couche", series: 3, repsMin: 6, repsMax: 10 };
const programme = (id: string, nom: string) => ({ id, nom, description: "fictif", seancesParSemaine: 1, jours: [{ jourId: "j", nom: "Jour", creneaux: [creneau] }] });

let moi: string;
let autre: string;

interface Reponse {
  texte: string;
  erreur: boolean;
}

async function appeler(outil: string, args: Record<string, unknown> = {}): Promise<Reponse> {
  const r = await POST(
    new Request("http://localhost:3000/api/mcp", {
      method: "POST",
      headers: { "content-type": "application/json", accept: "application/json, text/event-stream", authorization: `Bearer ${JETON}` },
      body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/call", params: { name: outil, arguments: args } }),
    }),
  );
  const brut = await r.text();
  const data = brut.split("\n").find((l) => l.startsWith("data:"));
  const corps = JSON.parse(data ? data.slice("data:".length) : brut) as {
    result?: { content: { text: string }[]; isError?: boolean };
    error?: { message: string };
  };
  if (corps.error) return { texte: corps.error.message, erreur: true };
  return { texte: corps.result?.content[0]?.text ?? "", erreur: corps.result?.isError === true };
}

const donnees = async (outil: string, args: Record<string, unknown> = {}): Promise<unknown> => {
  const r = await appeler(outil, args);
  expect(r.erreur, r.texte).toBe(false);
  return JSON.parse(r.texte);
};

beforeAll(async () => {
  vi.stubEnv("MCP_TOKEN_SHA256", EMPREINTE);
  vi.stubEnv("OWNER_EMAIL", EMAIL_MOI);
  const db = testDb.db as DB;
  moi = (await accountRepository.create({ email: EMAIL_MOI, passwordHash: "x" }, db)).id;
  autre = (await accountRepository.create({ email: "lecture-autre@example.com", passwordHash: "x" }, db)).id;
  await profilRepository.upsert({ accountId: moi, sexe: "homme", naissance: "2005-03-14", tailleCm: 178, poidsKg: 75, masseGrassePct: null, activite: "moderee", objectif: "masse", rythmePctSemaine: null }, db);
  await seanceRepository.choisirProgramme(moi, "full-body-3", db);
  await journalRepository.ajouterPesees(
    [
      { accountId: moi, jour: decalerJour(AUJOURDHUI, -3), poidsKg: 80.5 },
      { accountId: moi, jour: decalerJour(AUJOURDHUI, -1), poidsKg: 80.1 },
      { accountId: autre, jour: decalerJour(AUJOURDHUI, -2), poidsKg: 55.5 },
    ],
    db,
  );
  const ligne = (id: number, accountId: string, nom: string) => ({ id: idSeance(id), accountId, jour: HIER, repas: "midi" as const, source: "perso" as const, ref: nom, nom, quantiteG: 100, kcal: 120, proteines: 10, glucides: 5, lipides: 2 });
  await journalRepository.ajouterLignes([ligne(50, moi, "Skyr maison"), ligne(51, autre, "Plat de l'autre")], db);
  const debut = new Date(`${HIER}T18:00:00.000Z`);
  await seanceRepository.ajouterSeances(
    [
      { id: idSeance(1), accountId: moi, programmeId: "full-body-3", jourId: "a", debutA: debut },
      { id: idSeance(2), accountId: autre, programmeId: "full-body-3", jourId: "a", debutA: debut },
    ],
    db,
  );
  const serie = (n: number, seanceId: string, accountId: string) => ({ id: `eeeeeeee-eeee-4eee-8eee-${String(n).padStart(12, "0")}`, seanceId, accountId, exerciceId: "squat", position: 1, numero: 1, chargeKg: n === 1 ? 61 : 99, reps: 8, faiteA: new Date(debut.getTime() + 60_000) });
  await seanceRepository.ajouterSeries([serie(1, idSeance(1), moi), serie(2, idSeance(2), autre)], db);
  await creerAlimentPerso(moi, { nom: "Fromage blanc maison", kcal: 80, proteines: 8, glucides: 4, lipides: 3, portionG: null });
  await creerAlimentPerso(autre, { nom: "Fromage blanc zorglub", kcal: 80, proteines: 8, glucides: 4, lipides: 3, portionG: null });
  await ecrireProgrammePerso(moi, programme("perso-moi", "Programme de moi"));
  await ecrireProgrammePerso(autre, programme("perso-autre", "Programme de l'autre"));
  await ecrireProposition(moi, { id: "fiche-moi", titre: "Fiche de moi", contenu: { blocs: [bloc] } });
  await ecrireProposition(autre, { id: "fiche-autre", titre: "Fiche de l'autre", contenu: { blocs: [bloc] } });
});

afterAll(async () => {
  vi.unstubAllEnvs();
  await testDb.close();
});

beforeEach(() => {
  vi.spyOn(console, "info").mockImplementation(() => undefined);
  vi.spyOn(console, "warn").mockImplementation(() => undefined);
});

describe("tools/list", () => {
  it("contient ping et les dix outils de lecture, tous en lecture seule (les écritures sont dans connecteur-ecriture)", async () => {
    const r = await POST(
      new Request("http://localhost:3000/api/mcp", {
        method: "POST",
        headers: { "content-type": "application/json", accept: "application/json, text/event-stream", authorization: `Bearer ${JETON}` },
        body: JSON.stringify({ jsonrpc: "2.0", id: 2, method: "tools/list", params: {} }),
      }),
    );
    const brut = await r.text();
    const data = brut.split("\n").find((l) => l.startsWith("data:"));
    const { result } = JSON.parse(data ? data.slice("data:".length) : brut) as { result: { tools: { name: string; annotations?: { readOnlyHint?: boolean } }[] } };
    const lectures = result.tools.filter((t) => t.annotations?.readOnlyHint === true);
    expect(lectures.map((t) => t.name).sort()).toEqual(["ping", ...OUTILS_LECTURE].sort());
  });
});

describe("sans consentement", () => {
  it("refuse chacun des dix outils avec un message lisible", async () => {
    const entrees: Record<string, Record<string, unknown>> = {
      lire_seance: { id: idSeance(1) },
      lire_pesees: { du: HIER, au: AUJOURDHUI },
      chercher_aliment: { requete: "pomme" },
      lire_seance_a_proposer: { id: "fiche-moi" },
    };
    for (const outil of OUTILS_LECTURE) {
      const r = await appeler(outil, entrees[outil] ?? {});
      expect(r, outil).toEqual({ texte: MESSAGE_CONSENTEMENT_REQUIS, erreur: true });
    }
  });
});

describe("avec consentement", () => {
  beforeAll(async () => {
    await setConsent(moi, "claude_connector", true);
    await setConsent(moi, "store_health_data", true);
    await setConsent(autre, "claude_connector", true);
    await setConsent(autre, "store_health_data", true);
  });

  it("lire_journee : mes repas du jour demandé, jamais ceux de l'autre compte", async () => {
    const r = await appeler("lire_journee", { jour: HIER });
    expect(r.erreur).toBe(false);
    expect(r.texte).toContain("Skyr maison");
    expect(r.texte).not.toContain("Plat de l'autre");
  });

  it("lire_etat_seance : la séance à faire du programme actif", async () => {
    expect(await donnees("lire_etat_seance")).toMatchObject({ programme: { id: "full-body-3" } });
  });

  it("lire_seances : mon historique seulement, curseur absent quand tout tient", async () => {
    const page = (await donnees("lire_seances")) as { seances: { id: string }[]; curseurSuivant?: string };
    expect(page.seances.map((s) => s.id)).toEqual([idSeance(1)]);
    expect(page.curseurSuivant).toBeUndefined();
  });

  it("lire_seance : le détail de ma séance, introuvable pour celle de l'autre compte", async () => {
    const detail = await appeler("lire_seance", { id: idSeance(1) });
    expect(detail.erreur).toBe(false);
    expect(detail.texte).toContain("61");
    const interdit = await appeler("lire_seance", { id: idSeance(2) });
    expect(interdit).toEqual({ texte: "Séance introuvable", erreur: true });
  });

  it("lire_bilan : la courbe de mon poids, sans la pesée de l'autre compte", async () => {
    const r = await appeler("lire_bilan");
    expect(r.erreur).toBe(false);
    expect(r.texte).toContain('"brutKg":80.5');
    expect(r.texte).not.toContain("55.5");
  });

  it("lire_pesees : ma fenêtre, la plus ancienne d'abord", async () => {
    const pesees = await donnees("lire_pesees", { du: decalerJour(AUJOURDHUI, -10), au: AUJOURDHUI });
    expect(pesees).toEqual([
      { jour: decalerJour(AUJOURDHUI, -3), poidsKg: 80.5 },
      { jour: HIER, poidsKg: 80.1 },
    ]);
  });

  it("chercher_aliment : mon aliment, jamais celui de l'autre compte", async () => {
    const trouves = (await donnees("chercher_aliment", { requete: "fromage blanc" })) as { nom: string }[];
    expect(trouves.map((a) => a.nom)).toContain("Fromage blanc maison");
    expect(trouves.map((a) => a.nom)).not.toContain("Fromage blanc zorglub");
  });

  it("lire_programmes : ceux du code et le mien, pas celui de l'autre compte", async () => {
    const ids = ((await donnees("lire_programmes")) as { id: string }[]).map((p) => p.id);
    expect(ids).toContain("full-body-3");
    expect(ids).toContain("perso-moi");
    expect(ids).not.toContain("perso-autre");
  });

  it("lire_seances_a_proposer : mes fiches, filtrées par la recherche", async () => {
    const tout = (await donnees("lire_seances_a_proposer")) as { fiches: { id: string }[] };
    expect(tout.fiches.map((f) => f.id)).toEqual(["fiche-moi"]);
    const rien = (await donnees("lire_seances_a_proposer", { recherche: "introuvable-xyz" })) as { fiches: unknown[] };
    expect(rien.fiches).toEqual([]);
  });

  it("lire_seance_a_proposer : ma fiche, introuvable pour celle de l'autre compte", async () => {
    expect(await donnees("lire_seance_a_proposer", { id: "fiche-moi" })).toMatchObject({ fiche: { id: "fiche-moi" } });
    expect(await appeler("lire_seance_a_proposer", { id: "fiche-autre" })).toEqual({ texte: "Séance à proposer introuvable", erreur: true });
  });
});

describe("bornes et erreurs", () => {
  it("refuse une limite de 51 et accepte 50", async () => {
    const trop = await appeler("lire_seances", { limite: 51 });
    expect(trop.erreur).toBe(true);
    expect(trop.texte).toMatch(/50/);
    expect((await appeler("lire_seances", { limite: 50 })).erreur).toBe(false);
  });

  it("refuse une fenêtre de 32 jours et accepte 31", async () => {
    const du = "2026-01-01";
    const trop = await appeler("lire_pesees", { du, au: "2026-02-01" });
    expect(trop.erreur).toBe(true);
    expect(trop.texte).toMatch(/31 jours/);
    expect((await appeler("lire_pesees", { du, au: "2026-01-31" })).erreur).toBe(false);
  });

  it("refuse un curseur forgé et un identifiant de séance mal formé", async () => {
    expect((await appeler("lire_seances", { curseur: "forge" })).erreur).toBe(true);
    expect((await appeler("lire_seance", { id: "pas-un-uuid" })).erreur).toBe(true);
  });

  it("journalise l'outil et son issue, jamais d'argument ni de résultat", async () => {
    await appeler("lire_pesees", { du: decalerJour(AUJOURDHUI, -10), au: AUJOURDHUI });
    await appeler("lire_seance", { id: idSeance(2) });
    const sortie = JSON.stringify(vi.mocked(console.info).mock.calls);
    expect(sortie).toContain('"outil":"lire_pesees"');
    expect(sortie).toMatch(/"outil":"lire_seance","statut":"erreur"/);
    for (const interdit of ["80.5", idSeance(2), "Séance introuvable", JETON]) expect(sortie).not.toContain(interdit);
  });

  it("répond par une erreur « réduis la période » plutôt que de tronquer une réponse trop grosse", async () => {
    const texte = "x".repeat(600);
    const gros = { blocs: [{ nom: "Gros", ex: Array.from({ length: 40 }, () => ({ n: texte })) }] };
    for (let i = 0; i < 6; i += 1) await ecrireProposition(moi, { id: `gros-${i}`, titre: `Gros ${i}`, contenu: gros });
    const r = await appeler("lire_seances_a_proposer");
    expect(r.erreur).toBe(true);
    expect(r.texte).toContain("réduis la période");
    expect(r.texte.length).toBeLessThan(200);
  });
});
