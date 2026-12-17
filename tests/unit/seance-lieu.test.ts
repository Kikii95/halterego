import { describe, expect, it } from "vitest";
import { listeDuLieu, aUneVersionMaisonEtat } from "@/components/seance/lieu";
import { ECRITURE_SEANCE, repriseLocale } from "@/lib/offline/seance";
import type { QueuedWrite } from "@/lib/offline/queue";
import { planJour, type Creneau } from "@/lib/training";
import { carnet, etatInitial } from "@/lib/training/carnet";

// Le lieu de la séance côté client : bascule sans requête avant la première série, figé ensuite, gardé par la file hors ligne.

const c = (exerciceId: string): Creneau => ({ exerciceId, series: 3, repsMin: 8, repsMax: 12 });
const salle = planJour({ id: "j", nom: "J", creneaux: [c("developpe-couche")] }, new Map());
const maison = planJour({ id: "j", nom: "J", creneaux: [c("pompes"), c("tractions")] }, new Map(), { maison: true });
const listes = { exercices: salle, dureeMin: 40, exercicesMaison: maison, dureeMinMaison: 25 };

describe("liste du lieu", () => {
  it("rend la liste et la durée du lieu choisi", () => {
    expect(listeDuLieu(listes, false)).toEqual({ exercices: salle, dureeMin: 40 });
    expect(listeDuLieu(listes, true)).toEqual({ exercices: maison, dureeMin: 25 });
  });

  it("retombe sur la salle quand la journée n'a pas de version maison", () => {
    const sans = { ...listes, exercicesMaison: null, dureeMinMaison: null };
    expect(listeDuLieu(sans, true).exercices).toBe(salle);
    expect(aUneVersionMaisonEtat(sans)).toBe(false);
    expect(aUneVersionMaisonEtat(listes)).toBe(true);
  });
});

describe("action « lieu » du carnet", () => {
  it("remplace toute la liste avant la séance", () => {
    const e = carnet(etatInitial(salle), { type: "lieu", exercices: maison });
    expect(e.exercices).toBe(maison);
    expect(e.courant).toBe(0);
  });

  it("ne change plus rien une fois la séance commencée", () => {
    const commence = carnet(etatInitial(salle), { type: "commencer", seanceId: "s", debutA: "2026-12-14T18:00:00Z" });
    expect(carnet(commence, { type: "lieu", exercices: maison }).exercices).toBe(salle);
  });
});

describe("lieu dans la file hors ligne", () => {
  const SEANCE = { id: "11111111-1111-4111-8111-111111111111", programmeId: "p", jourId: "a", debutA: "2026-12-14T18:00:00.000Z" };
  const ecrit = (maisonOui: boolean): QueuedWrite => ({
    id: 1,
    queuedAt: 1,
    endpoint: ECRITURE_SEANCE.SERIE,
    input: {
      seance: { ...SEANCE, maison: maisonOui },
      serie: { id: "22222222-2222-4222-8222-222222222221", exerciceId: "pompes", position: 0, numero: 1, chargeKg: 0, reps: 12, faiteA: "2026-12-14T18:05:00.000Z" },
    },
  });

  it("la reprise rend le lieu de la première série", () => {
    expect(repriseLocale([ecrit(true)], null, "a")?.maison).toBe(true);
    expect(repriseLocale([ecrit(false)], null, "a")?.maison).toBe(false);
  });
});
