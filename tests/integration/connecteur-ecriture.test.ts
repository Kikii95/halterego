import { createHash } from "node:crypto";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { DB } from "@/db/client";

// Outils d'écriture du connecteur (ADR-0004 § 4) appelés par la route, sur un vrai Postgres en mémoire.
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
const { programmePersoRepository } = await import("@/lib/server/repositories/programme-perso.repo");
const { setConsent } = await import("@/lib/server/services/consent.service");
const { uuidParCle } = await import("@/lib/server/services/connecteur-cle");
const { decalerJour } = await import("@/lib/nutrition");
const { MESSAGE_CONSENTEMENT_REQUIS } = await import("@/core/constants");

const JETON = `hego_mcp_${"w".repeat(43)}`;
const EMPREINTE = createHash("sha256").update(JETON, "utf8").digest("hex");
const EMAIL_MOI = "ecriture-moi@example.com";
const OUTILS_ECRITURE = [
  "noter_pesee", "ajouter_repas", "ajouter_repas_libre", "noter_serie",
  "terminer_seance", "noter_note_seance", "ecrire_programme", "ecrire_exercice_perso", "choisir_programme", "ecrire_seance_a_proposer", "ecrire_version_maison",
];

const HIER = decalerJour(new Date().toISOString().slice(0, 10), -1);
const MAINTENANT = () => new Date().toISOString();
const creneau = { exerciceId: "developpe-couche", series: 3, repsMin: 6, repsMax: 10 };
const programme = { id: "perso-ecriture", nom: "Programme d'écriture", description: "fictif", seancesParSemaine: 1, jours: [{ jourId: "j", nom: "Jour", creneaux: [creneau] }] };
const exercicePerso = { id: "perso-curl-ecriture", nom: "Curl écrit", primaires: ["biceps"], materiel: "halteres", polyarticulaire: false };
const fiche = { id: "fiche-ecriture", titre: "Fiche écrite", contenu: { blocs: [{ nom: "Séance", ex: [{ n: "Squat", series: "3 × 8" }] }] } };
const serie = (cleSeance: string, cleSerie: string, extra: Record<string, unknown> = {}) => ({
  cle_seance: cleSeance, cle_serie: cleSerie, programmeId: "full-body-3", jourId: "a", debutA: MAINTENANT(),
  exerciceId: "squat", position: 1, numero: 1, chargeKg: 60, reps: 8, faiteA: MAINTENANT(), ...extra,
});
let moi: string;
let autre: string;

interface Reponse {
  texte: string;
  erreur: boolean;
}

async function rpc(corps: object, jeton?: string): Promise<Response> {
  const headers: Record<string, string> = { "content-type": "application/json", accept: "application/json, text/event-stream" };
  if (jeton) headers.authorization = jeton;
  return POST(new Request("http://localhost:3000/api/mcp", { method: "POST", headers, body: JSON.stringify({ jsonrpc: "2.0", id: 1, ...corps }) }));
}

const lireCorps = async (r: Response) => {
  const brut = await r.text();
  const data = brut.split("\n").find((l) => l.startsWith("data:"));
  return JSON.parse(data ? data.slice("data:".length) : brut);
};

async function appeler(outil: string, args: Record<string, unknown> = {}): Promise<Reponse> {
  const corps = (await lireCorps(await rpc({ method: "tools/call", params: { name: outil, arguments: args } }, `Bearer ${JETON}`))) as {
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

const lignesDuJour = async (jour: string) => (await journalRepository.lignesDuJour(moi, jour, testDb.db as DB)).length;
const seriesDe = async (cleSeance: string) => (await seanceRepository.seriesDeSeance(uuidParCle(moi, "seance", cleSeance), moi, testDb.db as DB)).length;

beforeAll(async () => {
  vi.stubEnv("MCP_TOKEN_SHA256", EMPREINTE);
  vi.stubEnv("OWNER_EMAIL", EMAIL_MOI);
  const db = testDb.db as DB;
  moi = (await accountRepository.create({ email: EMAIL_MOI, passwordHash: "x" }, db)).id;
  autre = (await accountRepository.create({ email: "ecriture-autre@example.com", passwordHash: "x" }, db)).id;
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
  it("contient les onze outils d'écriture, idempotents et non destructifs, et aucun outil de suppression", async () => {
    const { result } = (await lireCorps(await rpc({ method: "tools/list", params: {} }, `Bearer ${JETON}`))) as {
      result: { tools: { name: string; annotations?: Record<string, boolean> }[] };
    };
    const noms = result.tools.map((t) => t.name);
    for (const outil of OUTILS_ECRITURE) {
      const def = result.tools.find((t) => t.name === outil);
      expect(def, outil).toBeDefined();
      expect(def?.annotations).toMatchObject({ idempotentHint: true, destructiveHint: false, readOnlyHint: false });
    }
    expect(noms.filter((n) => /supprim|effac|retir|delete|remove/i.test(n))).toEqual([]);
  });
});

describe("sans consentement", () => {
  it("refuse chacun des onze outils avec un message lisible, sans rien écrire", async () => {
    const entrees: Record<string, Record<string, unknown>> = {
      noter_pesee: { jour: HIER, poidsKg: 80 },
      ajouter_repas: { cle: "sc-1", jour: HIER, repas: "midi", source: "ciqual", ref: "x", quantiteG: 100 },
      ajouter_repas_libre: { cle: "sc-2", jour: HIER, repas: "midi", nom: "Plat", kcal: 500, proteinesG: 30 },
      noter_serie: serie("sc-s", "sc-r"),
      terminer_seance: { cle_seance: "sc-s", finA: MAINTENANT() },
      noter_note_seance: { cle_seance: "sc-s", texte: "bien" },
      ecrire_programme: programme,
      ecrire_exercice_perso: exercicePerso,
      choisir_programme: { programmeId: "full-body-3" },
      ecrire_seance_a_proposer: fiche,
      ecrire_version_maison: { programmeId: "perso-ecriture", jourId: "j", creneaux: [creneau] },
    };
    for (const outil of OUTILS_ECRITURE) expect(await appeler(outil, entrees[outil] ?? {}), outil).toEqual({ texte: MESSAGE_CONSENTEMENT_REQUIS, erreur: true });
    expect(await lignesDuJour(HIER)).toBe(0);
    expect(await seriesDe("sc-s")).toBe(0);
  });
});

describe("avec consentement", () => {
  beforeAll(async () => {
    await setConsent(moi, "claude_connector", true);
    await setConsent(moi, "store_health_data", true);
  });

  it("noter_pesee : la pesée se relit par lire_pesees, rejouée elle remplace sans doublon", async () => {
    await donnees("noter_pesee", { jour: HIER, poidsKg: 80.4 });
    await donnees("noter_pesee", { jour: HIER, poidsKg: 80.2 });
    expect(await donnees("lire_pesees", { du: HIER, au: HIER })).toEqual([{ jour: HIER, poidsKg: 80.2 }]);
  });

  it("ajouter_repas : la ligne se relit par lire_journee ; même clé rejouée = aucune ligne de plus, la dernière quantité gagne", async () => {
    const entree = { cle: "midi-1", jour: HIER, repas: "midi", source: "ciqual", ref: "20000", quantiteG: 150 };
    const trouves = (await donnees("chercher_aliment", { requete: "pomme" })) as { source: string; ref: string }[];
    const aliment = trouves[0];
    expect(aliment).toBeDefined();
    const args = { ...entree, source: aliment?.source, ref: aliment?.ref };
    expect(await donnees("ajouter_repas", args)).toMatchObject({ creee: true });
    const avant = await lignesDuJour(HIER);
    expect(await donnees("ajouter_repas", args)).toMatchObject({ creee: false });
    expect(await donnees("ajouter_repas", { ...args, quantiteG: 999 })).toMatchObject({ creee: false });
    expect(await lignesDuJour(HIER)).toBe(avant);
    const ligne = () => journalRepository.findLigne(uuidParCle(moi, "ajouter_repas", "midi-1"), testDb.db as DB);
    const { nom, kcal, createdAt } = (await ligne()) ?? {};
    expect(await ligne()).toMatchObject({ quantiteG: 999 });
    await donnees("ajouter_repas", args);
    expect(await ligne()).toMatchObject({ quantiteG: 150, nom, kcal, createdAt });
    const journee = (await donnees("lire_journee", { jour: HIER })) as { lignes: { id: string; quantiteG: number }[] };
    expect(journee.lignes.find((l) => l.id === uuidParCle(moi, "ajouter_repas", "midi-1"))?.quantiteG).toBe(150);
    expect(await donnees("ajouter_repas", { ...args, cle: "midi-2" })).toMatchObject({ creee: true });
    expect(await lignesDuJour(HIER)).toBe(avant + 1);
  });

  it("ajouter_repas_libre : relu avec ses kcal, même clé rejouée = aucune ligne de plus, les dernières valeurs gagnent", async () => {
    const args = { cle: "soir-libre", jour: HIER, repas: "soir", nom: "Restaurant fictif", kcal: 800, proteinesG: 40 };
    const avant = await lignesDuJour(HIER);
    expect(await donnees("ajouter_repas_libre", args)).toMatchObject({ creee: true });
    const kcal = async () => {
      const journee = (await donnees("lire_journee", { jour: HIER })) as { lignes: { nom: string; pour100: { kcal: number } }[] };
      return journee.lignes.find((l) => l.nom === "Restaurant fictif")?.pour100.kcal;
    };
    expect(await kcal()).toBe(800);
    expect(await donnees("ajouter_repas_libre", { ...args, kcal: 100 })).toMatchObject({ creee: false });
    expect(await lignesDuJour(HIER)).toBe(avant + 1);
    expect(await kcal()).toBe(100);
    await donnees("ajouter_repas_libre", args);
    expect(await kcal()).toBe(800);
  });

  it("noter_serie, noter_note_seance et terminer_seance : une séance d'un programme du code, relue par lire_seance", async () => {
    await donnees("noter_serie", serie("seance-code", "serie-code-1"));
    await donnees("noter_serie", serie("seance-code", "serie-code-2", { numero: 2, chargeKg: 62.5 }));
    const avant = await seriesDe("seance-code");
    expect(avant).toBe(2);
    await donnees("noter_serie", serie("seance-code", "serie-code-1", { chargeKg: 65 }));
    expect(await seriesDe("seance-code")).toBe(avant);
    await donnees("noter_note_seance", { cle_seance: "seance-code", texte: "Bonne séance" });
    const id = uuidParCle(moi, "seance", "seance-code");
    await donnees("noter_note_seance", { id, texte: "Bonne séance, genoux ok" });
    await donnees("terminer_seance", { cle_seance: "seance-code", finA: MAINTENANT() });
    await donnees("terminer_seance", { cle_seance: "seance-code", finA: MAINTENANT() });
    const detail = (await donnees("lire_seance", { id })) as { notes: string; bilan: { lignes: { series?: unknown[] }[] } };
    expect(detail.notes).toBe("Bonne séance, genoux ok");
    expect(JSON.stringify(detail.bilan)).toContain("65");
    expect(await seriesDe("seance-code")).toBe(2);
  });

  it("ecrire_programme puis noter_serie sur ce programme personnel", async () => {
    expect(await donnees("ecrire_programme", programme)).toEqual({ id: "perso-ecriture", creee: true });
    expect(await donnees("ecrire_programme", { ...programme, nom: "Nom changé" })).toEqual({ id: "perso-ecriture", creee: false });
    const ids = ((await donnees("lire_programmes")) as { id: string; nom: string }[]).filter((p) => p.id === "perso-ecriture");
    expect(ids).toEqual([expect.objectContaining({ nom: "Programme d'écriture" })]);
    await donnees("noter_serie", serie("seance-perso", "serie-perso-1", { programmeId: "perso-ecriture", jourId: "j", exerciceId: "developpe-couche" }));
    expect(await seriesDe("seance-perso")).toBe(1);
  });

  it("ecrire_exercice_perso : créé, rejoué avec un autre nom il remplace sans doublon, puis utilisable par ecrire_programme", async () => {
    expect(await donnees("ecrire_exercice_perso", exercicePerso)).toEqual({ id: "perso-curl-ecriture", creee: true });
    expect(await donnees("ecrire_exercice_perso", { ...exercicePerso, nom: "Curl pupitre", unite: "s" })).toEqual({ id: "perso-curl-ecriture", creee: false });
    const lignes = await programmePersoRepository.listerExercices(moi, testDb.db as DB);
    expect(lignes.filter((e) => e.id === exercicePerso.id)).toEqual([expect.objectContaining({ nom: "Curl pupitre", unite: "s" })]);
    const avecExercice = { ...programme, id: "perso-avec-curl", jours: [{ jourId: "j", nom: "Jour", creneaux: [{ ...creneau, exerciceId: "perso-curl-ecriture" }] }] };
    expect(await donnees("ecrire_programme", avecExercice)).toEqual({ id: "perso-avec-curl", creee: true });
  });

  it("choisir_programme : un programme du code puis un programme personnel ; rejoué, rien ne change", async () => {
    const actif = async (compte: string) => (await seanceRepository.findProgramme(compte, testDb.db as DB))?.programmeId ?? null;
    expect(await donnees("choisir_programme", { programmeId: "full-body-3" })).toEqual({ programmeId: "full-body-3" });
    expect(await actif(moi)).toBe("full-body-3");
    await donnees("choisir_programme", { programmeId: "perso-ecriture" });
    await donnees("choisir_programme", { programmeId: "perso-ecriture" });
    expect([await actif(moi), await actif(autre)]).toEqual(["perso-ecriture", null]);
  });

  it("ecrire_seance_a_proposer : relue par lire_seance_a_proposer, rejouée sans doublon", async () => {
    expect(await donnees("ecrire_seance_a_proposer", fiche)).toEqual({ id: "fiche-ecriture", creee: true });
    expect(await donnees("ecrire_seance_a_proposer", fiche)).toEqual({ id: "fiche-ecriture", creee: false });
    const liste = (await donnees("lire_seances_a_proposer")) as { fiches: { id: string }[] };
    expect(liste.fiches.filter((f) => f.id === "fiche-ecriture")).toHaveLength(1);
    expect(await donnees("lire_seance_a_proposer", { id: "fiche-ecriture" })).toMatchObject({ fiche: { titre: "Fiche écrite" } });
  });

  it("n'écrit jamais dans un autre compte : la même clé donne une autre ligne chez l'autre", async () => {
    expect(uuidParCle(moi, "ajouter_repas", "midi-1")).not.toBe(uuidParCle(autre, "ajouter_repas", "midi-1"));
    expect(await journalRepository.lignesDuJour(autre, HIER, testDb.db as DB)).toEqual([]);
  });
});

describe("entrées invalides", () => {
  it.each([
    ["clé en majuscules", "ajouter_repas", { cle: "Midi", jour: HIER, repas: "midi", source: "ciqual", ref: "x", quantiteG: 100 }],
    ["clé de 65 caractères", "ajouter_repas_libre", { cle: "a".repeat(65), jour: HIER, repas: "midi", nom: "P", kcal: 1, proteinesG: 1 }],
    ["quantité négative", "ajouter_repas", { cle: "neg", jour: HIER, repas: "midi", source: "ciqual", ref: "x", quantiteG: -5 }],
    ["poids hors bornes", "noter_pesee", { jour: HIER, poidsKg: 900 }],
    ["date mal formée", "noter_pesee", { jour: "hier", poidsKg: 80 }],
    ["charge hors bornes", "noter_serie", serie("inv", "inv-1", { chargeKg: 5000 })],
    ["note vide", "noter_note_seance", { cle_seance: "inv", texte: "  " }],
    ["note sans séance désignée", "noter_note_seance", { texte: "bien" }],
    ["programme sans préfixe perso-", "ecrire_programme", { ...programme, id: "full-body-9" }],
    ["exercice du code écrasé", "ecrire_exercice_perso", { ...exercicePerso, id: "squat" }],
    ["exercice sans muscle", "ecrire_exercice_perso", { ...exercicePerso, id: "perso-vide", primaires: [] }],
    ["programme actif inconnu", "choisir_programme", { programmeId: "perso-fantome" }],
    ["fiche sans bloc", "ecrire_seance_a_proposer", { ...fiche, contenu: { blocs: [] } }],
  ])("refuse : %s", async (_nom, outil, args) => {
    const r = await appeler(outil, args as Record<string, unknown>);
    expect(r.erreur).toBe(true);
    expect(r.texte.length).toBeGreaterThan(0);
  });

  it("refuse un jour à venir et un exercice inconnu avec une erreur typée lisible", async () => {
    const demain = decalerJour(HIER, 2);
    expect(await appeler("noter_pesee", { jour: demain, poidsKg: 80 })).toEqual({ texte: "Pas de saisie pour un jour à venir", erreur: true });
    expect(await appeler("noter_serie", serie("inv2", "inv2-1", { exerciceId: "exercice-inconnu" }))).toEqual({ texte: "Exercice inconnu", erreur: true });
    expect(await seriesDe("inv2")).toBe(0);
  });

  it("terminer_seance sur une séance inconnue : introuvable", async () => {
    expect(await appeler("terminer_seance", { cle_seance: "jamais-vue", finA: MAINTENANT() })).toEqual({ texte: "Séance introuvable", erreur: true });
  });
});

describe("verdict du jeton au journal", () => {
  const sortie = () => JSON.stringify(vi.mocked(console.info).mock.calls);
  const liste = { method: "tools/list", params: {} };

  beforeEach(() => {
    vi.mocked(console.info).mockClear();
  });

  it("journalise `absent` sans en-tête et `refuse` avec un mauvais jeton, jamais le jeton ni son empreinte", async () => {
    const mauvais = `Bearer hego_mcp_${"z".repeat(43)}`;
    expect((await rpc(liste)).status).toBe(401);
    expect((await rpc(liste, mauvais)).status).toBe(401);
    const refus = vi.mocked(console.info).mock.calls.map((c) => c[1] as Record<string, unknown> | undefined);
    expect(refus.filter((f) => f?.statut === 401).map((f) => f?.verdict)).toEqual(["absent", "refuse"]);
    for (const interdit of [JETON, EMPREINTE, "z".repeat(43)]) expect(sortie()).not.toContain(interdit);
  });

  it("n'ajoute pas de verdict à une requête acceptée", async () => {
    await rpc(liste, `Bearer ${JETON}`);
    const champs = vi.mocked(console.info).mock.calls.map((c) => c[1] as Record<string, unknown>);
    expect(champs.length).toBeGreaterThan(0);
    expect(champs.every((f) => !("verdict" in f))).toBe(true);
  });
});
