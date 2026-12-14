import { describe, expect, it } from "vitest";
import { PROPOSITIONS, SAISIE_SEANCE } from "@/core/constants";
import { ECRITURE_SEANCE, repriseLocale } from "@/lib/offline/seance";
import type { QueuedWrite } from "@/lib/offline/queue";
import {
  bilanSeance,
  decalageJourPasseMs,
  decrireBilan,
  jourChoisiValide,
  lectureSerie,
  lienGeste,
  plusAncienJourChoisi,
  type DescriptionLigne,
} from "@/lib/training";

// Les aides de l'écran de séance : lien du geste, jour passé, lecture des séries, bilan décrit, notes hors ligne.

describe("lien du geste", () => {
  it("garde une adresse http(s), cherche sinon sur le texte puis sur le nom", () => {
    expect(lienGeste("https://exemple.fr/squat", "Squat")).toBe("https://exemple.fr/squat");
    expect(lienGeste("squat barre exercice", "Squat")).toBe(`${PROPOSITIONS.RECHERCHE_VIDEO}squat%20barre%20exercice`);
    expect(lienGeste(null, "Curl marteau")).toBe(`${PROPOSITIONS.RECHERCHE_VIDEO}Curl%20marteau`);
  });

  it("refuse tout autre schéma : un lien javascript: devient une recherche", () => {
    const lien = lienGeste("javascript:alert(1)", "Squat");
    expect(lien.startsWith(PROPOSITIONS.RECHERCHE_VIDEO)).toBe(true);
  });
});

describe("séance d'un jour passé", () => {
  it("la plage va de la borne du serveur moins la marge jusqu'à aujourd'hui", () => {
    const limite = plusAncienJourChoisi("2026-12-14");
    expect(limite).toBe("2026-12-02");
    expect(jourChoisiValide("2026-12-14", "2026-12-14")).toBe(true);
    expect(jourChoisiValide(limite, "2026-12-14")).toBe(true);
    expect(jourChoisiValide("2026-12-01", "2026-12-14")).toBe(false);
    expect(jourChoisiValide("2026-12-15", "2026-12-14")).toBe(false);
    expect(jourChoisiValide("hier", "2026-12-14")).toBe(false);
  });

  it("le décalage vaut n jours entiers, jamais négatif, nul aujourd'hui", () => {
    expect(decalageJourPasseMs("2026-12-14", "2026-12-14")).toBe(0);
    expect(decalageJourPasseMs("2026-12-11", "2026-12-14")).toBe(3 * 86_400_000);
    expect(decalageJourPasseMs("2026-12-20", "2026-12-14")).toBe(0);
  });

  it("la marge garde le jour le plus ancien dans la plage acceptée par le serveur", () => {
    const jours = SAISIE_SEANCE.RETARD_MAX_JOURS - SAISIE_SEANCE.JOUR_PASSE_MARGE_JOURS;
    expect(decalageJourPasseMs(plusAncienJourChoisi("2026-12-14"), "2026-12-14")).toBe(jours * 86_400_000);
  });
});

describe("lecture des séries", () => {
  it("charge × reps, durée seule, durée lestée, charge à choisir", () => {
    expect(lectureSerie("reps", 82.5, 8)).toBe("82,5 × 8");
    expect(lectureSerie("reps", null, 10)).toBe("à choisir × 10");
    expect(lectureSerie("s", 0, 45)).toBe("45 s");
    expect(lectureSerie("s", 10, 45)).toBe("10 kg × 45 s");
  });
});

describe("bilan décrit", () => {
  const serie = (exerciceId: string, position: number, chargeKg: number, reps: number) => ({
    exerciceId, position, chargeKg, reps, faiteA: `2026-12-14T18:0${position}:00.000Z`,
  });
  const bilan = bilanSeance("2026-12-14T18:00:00.000Z", null, [serie("carnet-curl", 0, 10, 10), serie("carnet-warm", 1, 0, 1), serie("gainage-planche", 2, 0, 45)], new Map([["carnet-curl", 5], ["gainage-planche", 5]]));
  const d = (nom: string, extra: Partial<DescriptionLigne> = {}): DescriptionLigne => ({ nom, unite: "reps", aCocher: false, superset: null, ...extra });

  it("nomme les exercices personnels, marque supersets, cases et durées ; ni record ni rep pour les deux derniers", () => {
    const decrit = decrireBilan(
      bilan,
      new Map([
        ["carnet-curl", d("Curl du carnet", { superset: "A" })],
        ["carnet-warm", d("Échauffement", { aCocher: true })],
        ["gainage-planche", d("Gainage", { unite: "s" })],
      ]),
    );
    expect(decrit.lignes.map((l) => [l.nom, l.superset, l.aCocher, l.unite, l.record])).toEqual([
      ["Curl du carnet", "A", false, "reps", true],
      ["Échauffement", null, true, "reps", false],
      ["Gainage", null, false, "s", false],
    ]);
    expect(decrit.records).toBe(1);
  });
});

describe("notes dans la file hors ligne", () => {
  const SEANCE = { id: "11111111-1111-4111-8111-111111111111", programmeId: "full-body-3", jourId: "a", debutA: "2026-12-14T18:00:00.000Z" };
  const ecrit = (endpoint: string, input: unknown, id: number): QueuedWrite => ({ id, endpoint, input, queuedAt: id });
  const serie = ecrit(
    ECRITURE_SEANCE.SERIE,
    { seance: SEANCE, serie: { id: "22222222-2222-4222-8222-222222222221", exerciceId: "squat", position: 0, numero: 1, chargeKg: 60, reps: 8, faiteA: "2026-12-14T18:05:00.000Z" } },
    1,
  );

  it("la reprise rend les dernières notes écrites pour la séance, et ignore celles d'une autre", () => {
    const file = [
      serie,
      ecrit(ECRITURE_SEANCE.NOTES, { seanceId: SEANCE.id, notes: "épaule gauche" }, 2),
      ecrit(ECRITURE_SEANCE.NOTES, { seanceId: SEANCE.id, notes: "épaule gauche, mieux" }, 3),
      ecrit(ECRITURE_SEANCE.NOTES, { seanceId: "33333333-3333-4333-8333-333333333333", notes: "autre" }, 4),
    ];
    expect(repriseLocale(file, null, "a")?.notes).toBe("épaule gauche, mieux");
    expect(repriseLocale([serie], null, "a")?.notes).toBeNull();
  });
});
