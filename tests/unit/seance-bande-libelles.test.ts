import { describe, expect, it } from "vitest";
import { initialeJour, libelleJour, majuscule, nomDeJournee, nomJourSemaine, numeroDuJour, semaine, type SeanceDuJour } from "@/lib/training";

const JEUDI = "2026-12-10";
const journees = [{ id: "haut", nom: "Haut du corps" }, { id: "bas", nom: "Bas du corps" }];
const terminee: SeanceDuJour = { id: "s1", terminee: true };

describe("bande de la semaine : libellés", () => {
  it("nomme les jours de la semaine de 1 = lundi à 7 = dimanche, et rien hors plage", () => {
    expect([1, 4, 7].map(nomJourSemaine)).toEqual(["lundi", "jeudi", "dimanche"]);
    expect(nomJourSemaine(0)).toBe("");
    expect(nomJourSemaine(8)).toBe("");
  });

  it("l'initiale est en capitale et le numéro vient de la date sans conversion", () => {
    expect([1, 2, 3, 7].map(initialeJour)).toEqual(["L", "M", "M", "D"]);
    expect(numeroDuJour("2026-12-07")).toBe(7);
    expect(numeroDuJour("2026-12-31")).toBe(31);
    expect(majuscule("jeudi")).toBe("Jeudi");
    expect(majuscule("")).toBe("");
  });

  it("retrouve le nom d'une journée ; inconnue ou absente = null", () => {
    expect(nomDeJournee(journees, "bas")).toBe("Bas du corps");
    expect(nomDeJournee(journees, "ancienne")).toBeNull();
    expect(nomDeJournee(journees, null)).toBeNull();
    expect(nomDeJournee([], "haut")).toBeNull();
  });

  it("le libellé dit le jour, son numéro, l'état et la journée prévue", () => {
    const bande = semaine(JEUDI, new Map([["2026-12-07", [terminee]]]), new Map([[1, "haut"], [5, "bas"]]));
    expect(libelleJour(bande[0]!, "Haut du corps")).toBe("Lundi 7 : faite, Haut du corps");
    expect(libelleJour(bande[4]!, "Bas du corps")).toBe("Vendredi 11 : prévue, Bas du corps");
    expect(libelleJour(bande[5]!, null)).toBe("Samedi 12 : repos");
  });
});
