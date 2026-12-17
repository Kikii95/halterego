import { describe, expect, it } from "vitest";
import { entreeDepuisForme, creneauNeuf, formeDepuisProgramme, jourNeuf, programmeNeuf, type CreneauForme } from "@/components/programme/editeur-forme";
import { avertissementSuperset, erreursExercice, erreursProgramme } from "@/components/programme/editeur-validation";

function valide() {
  const forme = programmeNeuf();
  forme.nom = "Mon programme";
  forme.jours = [{ ...jourNeuf("Haut"), creneaux: [{ ...creneauNeuf(), exerciceId: "squat" }] }];
  return forme;
}

const erreurs = (forme: ReturnType<typeof valide>) => erreursProgramme(entreeDepuisForme(forme, new Set()));

describe("éditeur de programme : validation du formulaire (schéma partagé)", () => {
  it("un programme complet n'a aucune erreur", () => {
    expect(erreurs(valide())).toEqual([]);
  });

  it("un nom vide : « à remplir », au bon endroit", () => {
    const forme = valide();
    forme.nom = "  ";
    expect(erreurs(forme)).toEqual([{ lieu: "nom", message: "à remplir" }]);
  });

  it("dit la journée et le créneau fautifs, avec une borne lisible", () => {
    const forme = valide();
    forme.jours.push({ ...jourNeuf("Bas"), creneaux: [{ ...creneauNeuf(), exerciceId: "squat" }, { ...creneauNeuf(), exerciceId: "squat", series: "0" }] });
    expect(erreurs(forme)).toEqual([{ lieu: "Journée 2, créneau 2 · séries", message: "au moins 1" }]);
  });

  it("un champ obligatoire resté vide ou illisible : « à remplir »", () => {
    const forme = valide();
    forme.jours[0]!.creneaux[0]!.repsMin = "";
    forme.jours[0]!.creneaux[0]!.exerciceId = "";
    const lieux = erreurs(forme).map((e) => `${e.lieu} : ${e.message}`);
    expect(lieux).toContain("Journée 1, créneau 1 · répétitions minimum : à remplir");
    expect(lieux).toContain("Journée 1, créneau 1 · exercice : à remplir");
  });

  it("un maximum sous le minimum garde le message du schéma", () => {
    const forme = valide();
    forme.jours[0]!.creneaux[0]!.repsMin = "12";
    forme.jours[0]!.creneaux[0]!.repsMax = "8";
    expect(erreurs(forme)).toEqual([{ lieu: "Journée 1, créneau 1", message: "Répétitions : maximum sous le minimum" }]);
  });

  it("une valeur au-delà de la borne : « au plus … »", () => {
    const forme = valide();
    forme.seancesParSemaine = "9";
    expect(erreurs(forme)).toEqual([{ lieu: "séances par semaine", message: "au plus 7" }]);
  });

  it("un exercice sans muscle principal est refusé avec son lieu", () => {
    const erreur = erreursExercice({ id: "perso-x", nom: "X", primaires: [], secondaires: [], materiel: "autre", polyarticulaire: false });
    expect(erreur).toEqual([{ lieu: "muscles principaux", message: "Au moins un muscle principal" }]);
  });
});

describe("éditeur de programme : conseil sur les supersets", () => {
  const rang = (superset: CreneauForme["superset"]): CreneauForme => ({ ...creneauNeuf(), superset });

  it("A suivi de B : rien à dire", () => {
    const liste = [rang("A"), rang("B")];
    expect(avertissementSuperset(liste, 0)).toBeNull();
    expect(avertissementSuperset(liste, 1)).toBeNull();
  });

  it("un A sans B après, un B sans A avant : un conseil", () => {
    expect(avertissementSuperset([rang("A"), rang("")], 0)).toMatch(/« A »/);
    expect(avertissementSuperset([rang(""), rang("B")], 1)).toMatch(/« B »/);
    expect(avertissementSuperset([rang("")], 0)).toBeNull();
  });
});

describe("éditeur de programme : variante « poste pris »", () => {
  it("une variante sans exercice est signalée comme telle, pas comme l'exercice du créneau", () => {
    const forme = valide();
    forme.jours[0]!.creneaux[0]!.variante = { exerciceId: "", repsMin: "", repsMax: "", chargeDepartKg: "", consigne: "", geste: "" };
    expect(erreurs(forme)).toEqual([{ lieu: "Journée 1, créneau 1 · variante, exercice", message: "à remplir" }]);
  });
});

describe("erreur dans la version maison", () => {
  it("dit où : journée, maison, créneau", () => {
    const f = formeDepuisProgramme({ id: "perso-x", nom: "X", description: "", seancesParSemaine: 1, jours: [{ id: "a", nom: "A", creneaux: [{ exerciceId: "squat", series: 3, repsMin: 8, repsMax: 12 }], maison: [{ exerciceId: "pompes", series: 3, repsMin: 8, repsMax: 12 }] }] });
    const jour = f.jours[0]!;
    const casse = { ...f, jours: [{ ...jour, maison: [{ ...jour.maison![0]!, series: "" }] }] };
    const lieux = erreursProgramme(entreeDepuisForme(casse, new Set())).map((e) => e.lieu);
    expect(lieux).toContain("Journée 1, maison, créneau 1 · séries");
  });
});
