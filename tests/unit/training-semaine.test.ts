import { describe, expect, it } from "vitest";
import { numeroJourSemaine, semaine, type SeanceDuJour } from "@/lib/training";

// Semaine du lundi 7 au dimanche 13 décembre 2026 ; « aujourd'hui » = jeudi 10.
const JEUDI = "2026-12-10";
const faite: SeanceDuJour = { id: "s1", terminee: true };
const commencee: SeanceDuJour = { id: "s2", terminee: false };
const etats = (bande: ReturnType<typeof semaine>) => bande.map((j) => j.etat);

describe("bande de la semaine", () => {
  it("planning partiel : lundi fait, mardi manqué, mercredi sans séance prévue = repos, jeudi en cours, vendredi prévu", () => {
    const planning = new Map([[1, "haut"], [2, "bas"], [4, "bras"], [5, "haut"]]);
    const seances = new Map([["2026-12-07", [faite]], ["2026-12-10", [commencee]]]);
    const bande = semaine(JEUDI, seances, planning);
    expect(bande.map((j) => j.jour)).toEqual(["2026-12-07", "2026-12-08", "2026-12-09", "2026-12-10", "2026-12-11", "2026-12-12", "2026-12-13"]);
    expect(etats(bande)).toEqual(["faite", "manquee", "repos", "en-cours", "prevue", "repos", "repos"]);
    expect(bande.map((j) => j.jourSemaine)).toEqual([1, 2, 3, 4, 5, 6, 7]);
    expect(bande[4]).toMatchObject({ prevu: "haut", estAujourdHui: false });
    expect(bande[3]).toMatchObject({ prevu: "bras", estAujourdHui: true });
  });

  it("planning vide : sept jours, tous au repos, aucun prévu", () => {
    const bande = semaine(JEUDI, new Map(), new Map());
    expect(bande).toHaveLength(7);
    expect(etats(bande)).toEqual(Array(7).fill("repos"));
    expect(bande.every((j) => j.prevu === null && j.seances.length === 0)).toBe(true);
  });

  it("une séance faite un jour sans prévision compte comme faite ; commencée un jour passé aussi", () => {
    const seances = new Map([["2026-12-08", [commencee]], ["2026-12-09", [faite]]]);
    expect(etats(semaine(JEUDI, seances, new Map())).slice(1, 3)).toEqual(["faite", "faite"]);
  });

  it("un dimanche appartient à la semaine qui finit ce jour-là (dimanche = 7)", () => {
    expect(numeroJourSemaine("2026-12-13")).toBe(7);
    const bande = semaine("2026-12-13", new Map(), new Map([[7, "bas"]]));
    expect(bande[0]?.jour).toBe("2026-12-07");
    expect(bande[6]).toMatchObject({ jour: "2026-12-13", etat: "prevue", estAujourdHui: true });
  });
});
