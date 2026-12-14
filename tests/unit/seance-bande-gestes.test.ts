import { describe, expect, it } from "vitest";
import { gestesDuJour, semaine, type SeanceDuJour } from "@/lib/training";

// Semaine du lundi 7 au dimanche 13 décembre 2026 ; « aujourd'hui » = jeudi 10.
const JEUDI = "2026-12-10";
const terminee: SeanceDuJour = { id: "s-faite", terminee: true };
const commencee: SeanceDuJour = { id: "s-cours", terminee: false };
const planning = new Map([[1, "haut"], [2, "bas"], [4, "haut"], [5, "bas"]]);

function bandeAvec(seances: [string, SeanceDuJour[]][]) {
  return semaine(JEUDI, new Map(seances), planning);
}

describe("bande de la semaine : gestes d'un jour touché", () => {
  it("aujourd'hui sans séance : ouvrir la séance du jour", () => {
    const g = gestesDuJour(bandeAvec([])[3]!, JEUDI);
    expect(g.carnet).toEqual({ href: "/seance", verbe: "Ouvrir la séance du jour" });
    expect(g.seances).toEqual([]);
  });

  it("aujourd'hui en cours : reprendre, sans doubler par le détail", () => {
    const g = gestesDuJour(bandeAvec([[JEUDI, [commencee]]])[3]!, JEUDI);
    expect(g.carnet).toEqual({ href: "/seance", verbe: "Reprendre la séance" });
    expect(g.seances).toEqual([]);
  });

  it("aujourd'hui déjà fait : ouvrir le carnet et voir la séance notée", () => {
    const g = gestesDuJour(bandeAvec([[JEUDI, [terminee]]])[3]!, JEUDI);
    expect(g.carnet?.href).toBe("/seance");
    expect(g.seances).toEqual([{ href: "/seance/s-faite", terminee: true }]);
  });

  it("un jour passé manqué se saisit après coup, à sa date", () => {
    const g = gestesDuJour(bandeAvec([])[1]!, JEUDI);
    expect(g.carnet).toEqual({ href: "/seance?date=2026-12-08", verbe: "Saisir une séance ce jour-là" });
  });

  it("un jour passé fait renvoie au détail, sans proposer d'en saisir une autre", () => {
    const g = gestesDuJour(bandeAvec([["2026-12-07", [terminee]]])[0]!, JEUDI);
    expect(g.carnet).toBeNull();
    expect(g.seances).toEqual([{ href: "/seance/s-faite", terminee: true }]);
  });

  it("un jour à venir ne s'ouvre pas : seule sa règle se règle", () => {
    const bande = bandeAvec([]);
    for (const i of [4, 5, 6]) expect(gestesDuJour(bande[i]!, JEUDI)).toEqual({ carnet: null, seances: [] });
  });

  it("un jour hors de la plage de saisie ne propose pas de carnet", () => {
    const ancien = { ...bandeAvec([])[1]!, jour: "2026-01-05" };
    expect(gestesDuJour(ancien, JEUDI).carnet).toBeNull();
  });
});
