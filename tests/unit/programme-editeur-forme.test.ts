import { describe, expect, it } from "vitest";
import { EDITEUR_PROGRAMME } from "@/core/constants";
import {
  creneauNeuf,
  entreeDepuisForme,
  entreeDepuisProgramme,
  fourchetteParDefaut,
  formeDepuisProgramme,
  genreExercice,
  jourNeuf,
  nombreOuNul,
  programmeNeuf,
} from "@/components/programme/editeur-forme";
import { basculer, choisirMuscle, entreeDepuisExercice, exerciceNeuf } from "@/components/programme/editeur-exercice";
import { CATALOGUE, PROGRAMMES, type Exercice, type Programme } from "@/lib/training";
import { exercicePersoSchema, programmePersoSchema } from "@/lib/validation/programme";

const programme: Programme = {
  id: "perso-haut",
  nom: "Haut du corps",
  description: "Deux jours",
  seancesParSemaine: 4,
  jours: [
    {
      id: "push",
      nom: "Push",
      creneaux: [
        { exerciceId: "developpe-couche", series: 4, repsMin: 6, repsMax: 10, reposS: 150, chargeDepartKg: 62.5, superset: "A", zone: "Banc", consigne: "Lent", geste: "https://exemple.fr/geste", sousTitre: "Lourd" },
        { exerciceId: "tractions", series: 3, repsMin: 6, repsMax: 10, superset: "B", variante: { exerciceId: "dips", repsMin: 8, repsMax: 12, chargeDepartKg: null, consigne: "Poste pris" } },
      ],
    },
    { id: "pull", nom: "Pull", creneaux: [] },
  ],
};

describe("éditeur de programme : formulaire → entrée du schéma", () => {
  it("un programme lu, ouvert dans le formulaire puis renvoyé, garde tout et reste valide", () => {
    const entree = entreeDepuisForme(formeDepuisProgramme(programme), new Set());
    expect(entree.id).toBe("perso-haut");
    expect(entree.jours.map((j) => j.jourId)).toEqual(["push", "pull"]);
    const [premier, second] = entree.jours[0]!.creneaux;
    expect(premier).toMatchObject({ exerciceId: "developpe-couche", series: 4, repsMin: 6, repsMax: 10, reposS: 150, chargeDepartKg: 62.5, superset: "A", zone: "Banc", geste: "https://exemple.fr/geste" });
    expect(second?.variante).toMatchObject({ exerciceId: "dips", repsMin: 8, repsMax: 12, consigne: "Poste pris" });
    expect(programmePersoSchema.safeParse(entree).success).toBe(true);
  });

  it("les champs vides deviennent « rien » (null), les textes sont rognés", () => {
    const forme = formeDepuisProgramme(programme);
    const creneau = forme.jours[0]!.creneaux[1]!;
    creneau.zone = "   ";
    creneau.consigne = "  doucement ";
    const sortie = entreeDepuisForme(forme, new Set()).jours[0]!.creneaux[1]!;
    expect(sortie.zone).toBeNull();
    expect(sortie.reposS).toBeNull();
    expect(sortie.consigne).toBe("doucement");
    expect(sortie.superset).toBe("B");
  });

  it("virgule ou point dans les nombres ; un texte illisible donne NaN, que le schéma refuse", () => {
    expect(nombreOuNul("82,5")).toBe(82.5);
    expect(nombreOuNul("")).toBeNull();
    expect(nombreOuNul("abc")).toBeNaN();
    const forme = formeDepuisProgramme(programme);
    forme.jours[0]!.creneaux[0]!.series = "abc";
    expect(programmePersoSchema.safeParse(entreeDepuisForme(forme, new Set())).success).toBe(false);
  });

  it("un programme neuf : l'identifiant naît du nom, sans reprendre un identifiant pris", () => {
    const forme = programmeNeuf();
    forme.nom = "Mon Push";
    forme.jours[0]!.nom = "Push";
    expect(entreeDepuisForme(forme, new Set()).id).toBe("perso-mon-push");
    expect(entreeDepuisForme(forme, new Set(["perso-mon-push"])).id).toBe("perso-mon-push-2");
  });

  it("une journée neuve prend l'identifiant de son nom ; les journées déjà là gardent le leur", () => {
    const forme = formeDepuisProgramme(programme);
    forme.jours[1]!.nom = "Tirage renommé";
    forme.jours.push(jourNeuf("Push"), jourNeuf("Jambes"));
    const ids = entreeDepuisForme(forme, new Set()).jours.map((j) => j.jourId);
    expect(ids).toEqual(["push", "pull", "push-2", "jambes"]);
  });

  it("recréer un programme supprimé donne la même entrée que son original", () => {
    const code = PROGRAMMES[0]!;
    const entree = entreeDepuisProgramme(code);
    expect(entree.id).toBe(code.id);
    expect(entree.jours).toHaveLength(code.jours.length);
    expect(entree.jours[0]!.creneaux[0]).toMatchObject({ exerciceId: code.jours[0]!.creneaux[0]!.exerciceId });
  });

  it("un créneau neuf prend la fourchette de ce que mesure l'exercice", () => {
    const d = EDITEUR_PROGRAMME;
    const gainage: Exercice = { id: "perso-gainage", nom: "Gainage", primaires: ["abdominaux"], secondaires: [], materiel: "poids-du-corps", polyarticulaire: false, unite: "s" };
    const echauffement: Exercice = { id: "perso-velo", nom: "Vélo", primaires: [], secondaires: [], materiel: "autre", polyarticulaire: false, aCocher: true };
    expect(creneauNeuf().series).toBe(String(d.SERIES_DEFAUT));
    expect(fourchetteParDefaut(gainage)).toEqual({ series: "3", repsMin: "30", repsMax: "60" });
    expect(fourchetteParDefaut(echauffement)).toEqual({ series: "1", repsMin: "1", repsMax: "1" });
    expect(new Set([genreExercice(CATALOGUE[0]), genreExercice(gainage), genreExercice(echauffement)]).size).toBe(3);
  });
});

describe("éditeur d'exercice personnel", () => {
  it("un exercice neuf, rempli, passe le schéma partagé", () => {
    const forme = { ...exerciceNeuf(), nom: "Curl pupitre", primaires: ["biceps" as const] };
    const entree = entreeDepuisExercice(forme, new Set());
    expect(entree.id).toBe("perso-curl-pupitre");
    expect(exercicePersoSchema.safeParse(entree).success).toBe(true);
  });

  it("un exercice sans muscle principal est refusé, sauf en case à cocher (qui n'en garde aucun)", () => {
    const sans = entreeDepuisExercice({ ...exerciceNeuf(), nom: "Vélo" }, new Set());
    expect(exercicePersoSchema.safeParse(sans).success).toBe(false);
    const coche = entreeDepuisExercice({ ...exerciceNeuf(), nom: "Vélo", aCocher: true, primaires: ["dos"], unite: "s" }, new Set());
    expect(coche).toMatchObject({ primaires: [], secondaires: [], unite: "reps", aCocher: true });
    expect(exercicePersoSchema.safeParse(coche).success).toBe(true);
  });

  it("un muscle est principal ou secondaire, jamais les deux", () => {
    const base = { ...exerciceNeuf(), primaires: ["dos" as const] };
    const apres = choisirMuscle(base, "secondaires", "dos");
    expect(apres.primaires).toEqual([]);
    expect(apres.secondaires).toEqual(["dos"]);
    expect(basculer(["a", "b"], "a")).toEqual(["b"]);
    expect(basculer(["a"], "b")).toEqual(["a", "b"]);
  });
});

describe("version maison dans l'éditeur", () => {
  const avecMaison: Programme = {
    id: "perso-mm",
    nom: "Mixte",
    description: "",
    seancesParSemaine: 2,
    jours: [{ id: "haut", nom: "Haut", creneaux: [{ exerciceId: "developpe-couche", series: 3, repsMin: 8, repsMax: 12 }], maison: [{ exerciceId: "pompes", series: 4, repsMin: 8, repsMax: 15 }] }],
  };

  it("garde la version maison à l'aller-retour et à l'enregistrement d'une journée modifiée côté salle", () => {
    const forme = formeDepuisProgramme(avecMaison);
    const jour = forme.jours[0]!;
    expect(jour.maison).toHaveLength(1);
    const modifiee = { ...forme, jours: [{ ...jour, nom: "Haut renommé", creneaux: [] }] };
    const entree = entreeDepuisForme(modifiee, new Set());
    expect(entree.jours[0]?.maison?.[0]?.exerciceId).toBe("pompes");
    expect(programmePersoSchema.safeParse({ ...entree, jours: [{ ...entree.jours[0]!, creneaux: [{ ...entree.jours[0]!.maison![0]! }] }] }).success).toBe(true);
  });

  it("retire la version maison en l'envoyant à null", () => {
    const forme = formeDepuisProgramme(avecMaison);
    const sans = { ...forme, jours: [{ ...forme.jours[0]!, maison: null }] };
    expect(entreeDepuisForme(sans, new Set()).jours[0]?.maison).toBeNull();
  });

  it("une version maison ouverte mais vide part à null (liste vide refusée par le schéma)", () => {
    const forme = formeDepuisProgramme(avecMaison);
    const vide = { ...forme, jours: [{ ...forme.jours[0]!, maison: [] }] };
    expect(entreeDepuisForme(vide, new Set()).jours[0]?.maison).toBeNull();
  });

  it("une journée sans version maison reste à null", () => {
    expect(jourNeuf("X").maison).toBeNull();
  });
});
