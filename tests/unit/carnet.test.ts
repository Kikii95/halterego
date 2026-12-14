import { describe, expect, it } from "vitest";
import { ECRITURE_SEANCE, repriseLocale } from "@/lib/offline/seance";
import { refusDefinitif } from "@/lib/offline/statut";
import type { QueuedWrite } from "@/lib/offline/queue";
import { planJour, programme } from "@/lib/training";
import { carnet, etatInitial, seanceComplete, serieAFaire, seriesDe, type EtatCarnet, type SerieCarnet } from "@/lib/training/carnet";

// La séance notée en mode avion : l'état du carnet ne dépend que des gestes, la reprise que de la file.

const JOUR = { id: "t", nom: "Test", creneaux: [
  { exerciceId: "squat", series: 2, repsMin: 6, repsMax: 10 },
  { exerciceId: "curl-halteres", series: 1, repsMin: 10, repsMax: 15 },
] };
const PLAN = planJour(JOUR, new Map());
const T0 = Date.parse("2026-10-21T18:00:00Z");

let n = 0;
function serie(etat: EtatCarnet, chargeKg: number, reps: number): SerieCarnet {
  const ex = etat.exercices[etat.courant]!;
  n += 1;
  return {
    id: `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`,
    exerciceId: ex.exerciceId,
    position: ex.position,
    numero: seriesDe(etat, ex.position).length + 1,
    chargeKg,
    reps,
    faiteA: new Date(T0 + n * 60_000).toISOString(),
  };
}
const valider = (e: EtatCarnet, c: number, r: number) => carnet(e, { type: "valider", serie: serie(e, c, r), maintenant: T0 });

describe("carnet de séance", () => {
  it("préremplit la première série avec la charge proposée (barre vide)", () => {
    expect(serieAFaire(etatInitial(PLAN))).toMatchObject({ numero: 1, chargeKg: 20, reps: 6 });
  });

  it("valider lance le repos de l'exercice, puis passe au suivant quand ses séries sont faites", () => {
    let e = carnet(etatInitial(PLAN), { type: "commencer", seanceId: "s", debutA: "x" });
    e = valider(e, 60, 8);
    expect(e.repos).toEqual({ finA: T0 + 180_000, totalS: 180 });
    expect(serieAFaire(e)).toMatchObject({ numero: 2, chargeKg: 60, reps: 6 });
    e = valider(carnet(e, { type: "finRepos" }), 60, 7);
    expect(e.courant).toBe(1);
    e = valider(e, 12, 12);
    expect(seanceComplete(e)).toBe(true);
    expect(e.repos).toBeNull();
  });

  it("corriger garde l'id et ne relance pas de repos ; seule la dernière série se retire", () => {
    let e = valider(etatInitial(PLAN), 60, 8);
    e = carnet(valider(carnet(e, { type: "finRepos" }), 60, 8), { type: "finRepos" });
    const [premiere, deuxieme] = seriesDe(e, 0);
    e = carnet(e, { type: "corriger", id: premiere!.id });
    e = carnet(e, { type: "valider", serie: { ...premiere!, reps: 9 }, maintenant: T0 });
    expect(seriesDe(e, 0).map((s) => s.reps)).toEqual([9, 8]);
    expect(e.repos).toBeNull();
    expect(carnet(e, { type: "supprimer", id: premiere!.id }).series).toHaveLength(2);
    expect(carnet(e, { type: "supprimer", id: deuxieme!.id }).series).toHaveLength(1);
  });

  it("+30 s allonge le repos ; la fusion fait primer les séries locales", () => {
    let e = valider(etatInitial(PLAN), 60, 8);
    e = carnet(e, { type: "allongerRepos", secondes: 30 });
    expect(e.repos).toEqual({ finA: T0 + 210_000, totalS: 210 });
    const locale = { ...seriesDe(e, 0)[0]!, reps: 10 };
    const fusion = carnet(e, { type: "fusionner", series: [locale], retirees: [] });
    expect(seriesDe(fusion, 0)[0]?.reps).toBe(10);
  });
});

const FB = programme("full-body-3")!;
const SEANCE = { id: "11111111-1111-4111-8111-111111111111", programmeId: FB.id, jourId: "a", debutA: "2026-10-21T18:00:00.000Z" };
const ecrit = (endpoint: string, input: unknown, id: number): QueuedWrite => ({ id, endpoint, input, queuedAt: id });
const serieFile = (id: string, numero: number) => ({
  seance: SEANCE,
  serie: { id, exerciceId: "squat", position: 0, numero, chargeKg: 60, reps: 8, faiteA: "2026-10-21T18:05:00.000Z" },
});
const S1 = "22222222-2222-4222-8222-222222222221";
const S2 = "22222222-2222-4222-8222-222222222222";

describe("reprise depuis la file hors ligne", () => {
  it("retrouve une séance commencée hors ligne que le serveur ne connaît pas", () => {
    const file = [ecrit(ECRITURE_SEANCE.SERIE, serieFile(S1, 1), 1), ecrit(ECRITURE_SEANCE.SERIE, serieFile(S2, 2), 2)];
    const r = repriseLocale(file, null, "a");
    expect(r).toMatchObject({ seanceId: SEANCE.id, debutA: SEANCE.debutA, retirees: [] });
    expect(r?.series.map((s) => s.numero)).toEqual([1, 2]);
  });
  it("ignore une séance terminée, une autre journée, et compte les retraits", () => {
    const fini = [ecrit(ECRITURE_SEANCE.SERIE, serieFile(S1, 1), 1), ecrit(ECRITURE_SEANCE.TERMINER, { seanceId: SEANCE.id, finA: SEANCE.debutA }, 2)];
    expect(repriseLocale(fini, null, "a")).toBeNull();
    expect(repriseLocale([ecrit(ECRITURE_SEANCE.SERIE, serieFile(S1, 1), 1)], null, "b")).toBeNull();
    const retrait = [ecrit(ECRITURE_SEANCE.SERIE, serieFile(S1, 1), 1), ecrit(ECRITURE_SEANCE.SUPPRIMER, { serieId: S1 }, 2)];
    expect(repriseLocale(retrait, SEANCE.id, "a")?.retirees).toEqual([S1]);
  });
});

describe("statuts de la file", () => {
  it("garde 401, 408, 429 et 5xx ; retire les autres refus", () => {
    expect([400, 403, 404, 409, 422].every(refusDefinitif)).toBe(true);
    expect([401, 408, 429, 500, 503].some(refusDefinitif)).toBe(false);
  });
});
