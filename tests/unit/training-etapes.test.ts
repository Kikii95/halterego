import { describe, expect, it } from "vitest";
import { ENTRAINEMENT } from "@/core/constants";
import { deroulerEtape, etapesDeSeance, planJour, reposApresSerie, type Creneau } from "@/lib/training";

const c = (exerciceId: string, extra: Partial<Creneau> = {}): Creneau => ({ exerciceId, series: 2, repsMin: 10, repsMax: 12, ...extra });
const plan = (...creneaux: Creneau[]) => planJour({ id: "j", nom: "J", creneaux }, new Map());

describe("étapes d'une séance", () => {
  it("superset A+B : 0 s de repos entre A et B, puis le repos de B", () => {
    const [etape] = etapesDeSeance(plan(c("curl-incline", { superset: "A", reposS: 0 }), c("extension-nuque-haltere", { superset: "B", reposS: 75 })));
    expect(etape?.exercices).toHaveLength(2);
    const suite = deroulerEtape(etape!);
    expect(suite.map((s) => `${s.exerciceId}#${s.rang}`)).toEqual([
      "curl-incline#1",
      "extension-nuque-haltere#1",
      "curl-incline#2",
      "extension-nuque-haltere#2",
    ]);
    expect(suite.map((s) => s.reposApresS)).toEqual([0, 75, 0, ENTRAINEMENT.REPOS_FIN_EXERCICE_S]);
  });

  it("l'exercice A d'un superset n'a jamais de repos, même sans durée réglée", () => {
    expect(plan(c("curl-incline", { superset: "A" }))[0]?.reposS).toBe(0);
  });

  it("un B sans A devant lui reste une étape à part", () => {
    expect(etapesDeSeance(plan(c("squat"), c("curl-marteau", { superset: "B" })))).toHaveLength(2);
  });

  it("repos de fin d'exercice : au moins 90 s après la dernière série, jamais moins que le repos réglé", () => {
    const [court, long] = plan(c("curl-marteau", { reposS: 45 }), c("squat", { reposS: 180 }));
    expect([1, 2].map((n) => reposApresSerie(court!, n))).toEqual([45, ENTRAINEMENT.REPOS_FIN_EXERCICE_S]);
    expect(reposApresSerie(long!, 2)).toBe(180);
  });

  it("zones : la zone suit les exercices jusqu'à la suivante, la nouvelle zone est signalée", () => {
    const etapes = etapesDeSeance(
      plan(c("pompes", { zone: "Banc" }), c("developpe-couche-halteres"), c("leg-curl-assis", { zone: "Machines" })),
    );
    expect(etapes.map((e) => [e.zone, e.nouvelleZone])).toEqual([
      ["Banc", true],
      ["Banc", false],
      ["Machines", true],
    ]);
  });
});
