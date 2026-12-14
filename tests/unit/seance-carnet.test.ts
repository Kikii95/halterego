import { describe, expect, it } from "vitest";
import { ENTRAINEMENT } from "@/core/constants";
import { catalogueAvec, planJour, type Creneau, type Exercice } from "@/lib/training";
import { carnet, etapesDe, etatInitial, serieAFaire, serieNotee, seriesDe, type EtatCarnet } from "@/lib/training/carnet";

// Le carnet par étapes : superset en alternance, variante « poste pris », case à cocher, repos réglé et de fin d'exercice.

const ECHAUFFEMENT: Exercice = { id: "perso-warm", nom: "Échauffement", primaires: [], secondaires: [], materiel: "autre", polyarticulaire: false, aCocher: true };
const CATALOGUE = catalogueAvec([ECHAUFFEMENT]);
const c = (exerciceId: string, extra: Partial<Creneau> = {}): Creneau => ({ exerciceId, series: 2, repsMin: 10, repsMax: 12, ...extra });
const plan = (...creneaux: Creneau[]) => planJour({ id: "j", nom: "J", creneaux }, new Map(), { catalogue: CATALOGUE });
const T0 = Date.parse("2026-12-14T18:00:00Z");

let n = 0;
function noter(etat: EtatCarnet, chargeKg: number, reps: number): EtatCarnet {
  const prochaine = serieAFaire(etat)!;
  n += 1;
  const id = `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
  const serie = serieNotee(etat, prochaine, { id, chargeKg, reps, faiteA: new Date(T0 + n * 60_000).toISOString() });
  return carnet(etat, { type: "valider", serie, maintenant: T0 });
}
const apresRepos = (e: EtatCarnet) => carnet(e, { type: "finRepos" });

describe("superset", () => {
  const SUPERSET = plan(
    c("curl-incline", { superset: "A", reposS: 0 }),
    c("extension-nuque-haltere", { superset: "B", reposS: 75 }),
    c("curl-marteau"),
  );

  it("ne fait qu'une étape du duo et alterne A1, B1, A2, B2", () => {
    let e = etatInitial(SUPERSET);
    expect(etapesDe(e)).toHaveLength(2);
    const ordre: string[] = [];
    for (let i = 0; i < 4; i += 1) {
      const s = serieAFaire(e)!;
      ordre.push(`${s.exercice.exerciceId}#${s.numero}`);
      e = apresRepos(noter(e, 10, 10));
    }
    expect(ordre).toEqual(["curl-incline#1", "extension-nuque-haltere#1", "curl-incline#2", "extension-nuque-haltere#2"]);
    expect(e.courant).toBe(1);
  });

  it("pas de repos après A, le repos de B après B, au moins 90 s après la dernière série", () => {
    let e = noter(etatInitial(SUPERSET), 10, 10);
    expect(e.repos).toBeNull();
    e = noter(e, 8, 10);
    expect(e.repos?.totalS).toBe(75);
    e = noter(apresRepos(e), 10, 10);
    expect(e.repos).toBeNull();
    e = noter(e, 8, 10);
    expect(e.repos?.totalS).toBe(ENTRAINEMENT.REPOS_FIN_EXERCICE_S);
  });

  it("la navigation compte les étapes, pas les exercices", () => {
    const e = etatInitial(SUPERSET);
    expect(carnet(e, { type: "aller", index: 9 }).courant).toBe(1);
    expect(serieAFaire(carnet(e, { type: "aller", index: 1 }))?.exercice.exerciceId).toBe("curl-marteau");
  });
});

describe("repos réglé et repos de fin d'exercice", () => {
  it("le repos réglé prime, relevé à 90 s après la dernière série", () => {
    const REGLE = plan(c("curl-halteres", { reposS: 45, series: 2 }), c("curl-marteau"));
    let e = noter(etatInitial(REGLE), 8, 10);
    expect(e.repos?.totalS).toBe(45);
    e = noter(apresRepos(e), 8, 10);
    expect(e.repos?.totalS).toBe(ENTRAINEMENT.REPOS_FIN_EXERCICE_S);
  });

  it("repos réglé à 0 : on enchaîne, aucun minuteur", () => {
    const e = noter(etatInitial(plan(c("curl-halteres", { reposS: 0 }), c("curl-marteau"))), 8, 10);
    expect(e.repos).toBeNull();
  });
});

describe("variante « poste pris »", () => {
  const VARIANTE = plan(c("squat", { variante: { exerciceId: "squat-bulgare", repsMin: 8, repsMax: 12 } }), c("curl-halteres"));

  it("la variante prend la place de l'exercice et les séries portent son identifiant", () => {
    let e = carnet(etatInitial(VARIANTE), { type: "variante", position: 0 });
    expect(serieAFaire(e)?.exercice.exerciceId).toBe("squat-bulgare");
    e = noter(e, 20, 10);
    expect(seriesDe(e, 0)[0]?.exerciceId).toBe("squat-bulgare");
  });

  it("plus de bascule une fois une série notée, et un exercice sans variante ne bascule pas", () => {
    let e = noter(carnet(etatInitial(VARIANTE), { type: "variante", position: 0 }), 20, 10);
    expect(carnet(e, { type: "variante", position: 0 }).variantes).toEqual([0]);
    e = etatInitial(VARIANTE);
    expect(carnet(e, { type: "variante", position: 1 }).variantes).toEqual([]);
    expect(carnet(carnet(e, { type: "variante", position: 0 }), { type: "variante", position: 0 }).variantes).toEqual([]);
  });

  it("une reprise reconnaît la variante faite à ses séries", () => {
    const faite = noter(carnet(etatInitial(VARIANTE), { type: "variante", position: 0 }), 20, 10);
    const reprise = etatInitial(VARIANTE, { series: faite.series, seanceId: "s", debutA: "x" });
    expect(reprise.variantes).toEqual([0]);
    expect(serieAFaire(reprise)?.exercice.exerciceId).toBe("squat-bulgare");
  });
});

describe("case à cocher", () => {
  const AVEC_CASE = plan(c(ECHAUFFEMENT.id, { series: 1, repsMin: 1, repsMax: 1, zone: "Échauffement" }), c("curl-halteres"));

  it("une série, pas de repos, l'étape suivante s'ouvre ; la défaire la rend", () => {
    const e = noter(etatInitial(AVEC_CASE), 0, 1);
    expect(e.repos).toBeNull();
    expect(e.courant).toBe(1);
    const id = seriesDe(e, 0)[0]!.id;
    const defaite = carnet(e, { type: "supprimer", id });
    expect(seriesDe(defaite, 0)).toHaveLength(0);
  });

  it("la case n'a ni proposition de charge ni record", () => {
    expect(AVEC_CASE[0]).toMatchObject({ aCocher: true, reposS: 0, recordE1rm: null });
    expect(AVEC_CASE[0]?.proposition.chargeKg).toBeNull();
  });
});

describe("exercice en secondes", () => {
  it("planifié en secondes, sans record", () => {
    const [gainage] = plan(c("gainage-planche", { repsMin: 30, repsMax: 60 }));
    expect(gainage).toMatchObject({ unite: "s", recordE1rm: null });
    expect(gainage?.proposition.repsCible).toBe(30);
  });
});

describe("en salle : au-delà du prévu, et la dernière série prévue", () => {
  const DEUX = plan(c("curl-incline", { reposS: 0 }), c("curl-marteau", { reposS: 0 }));

  it("une série validée au-delà du prévu reste sur son exercice", () => {
    let etat = noter(noter(etatInitial(DEUX), 20, 10), 20, 10);
    expect(etat.courant).toBe(1);
    etat = carnet(etat, { type: "aller", index: 0 });
    const apres = noter(etat, 20, 10);
    expect(seriesDe(apres, 0)).toHaveLength(3);
    expect(apres.courant).toBe(0);
    expect(serieAFaire(apres)).toMatchObject({ position: 0, numero: 4 });
  });

  it("la dernière série prévue enchaîne sur l'étape suivante", () => {
    const apres = noter(noter(etatInitial(DEUX), 20, 10), 20, 10);
    expect(apres.courant).toBe(1);
    expect(serieAFaire(apres)).toMatchObject({ position: 1, numero: 1 });
  });
});
