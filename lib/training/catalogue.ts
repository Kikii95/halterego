import { AppError } from "@/core/errors";
import type { CatalogueExercices, Exercice } from "./types";

// Catalogue des exercices, en français. Muscles ciblés d'après free-exercise-db (Unlicense,
// github.com/yuhonas/free-exercise-db) : les primaires comptent une série, les secondaires une demi (volume.ts).
// Les identifiants sont stables : ils sont écrits dans les séances enregistrées.

export const CATALOGUE: readonly Exercice[] = [
  { id: "developpe-couche", nom: "Développé couché", primaires: ["pectoraux"], secondaires: ["triceps", "epaules"], materiel: "barre", polyarticulaire: true },
  { id: "developpe-incline-barre", nom: "Développé incliné à la barre", primaires: ["pectoraux"], secondaires: ["epaules", "triceps"], materiel: "barre", polyarticulaire: true },
  { id: "developpe-couche-halteres", nom: "Développé couché aux haltères", primaires: ["pectoraux"], secondaires: ["triceps", "epaules"], materiel: "halteres", polyarticulaire: true },
  { id: "developpe-incline-halteres", nom: "Développé incliné aux haltères", primaires: ["pectoraux"], secondaires: ["epaules", "triceps"], materiel: "halteres", polyarticulaire: true },
  { id: "dips", nom: "Dips", primaires: ["pectoraux", "triceps"], secondaires: ["epaules"], materiel: "poids-du-corps", polyarticulaire: true },
  { id: "pompes", nom: "Pompes", primaires: ["pectoraux"], secondaires: ["triceps", "epaules"], materiel: "poids-du-corps", polyarticulaire: true },
  { id: "ecarte-poulie", nom: "Écarté à la poulie", primaires: ["pectoraux"], secondaires: [], materiel: "poulie", polyarticulaire: false },
  { id: "tractions", nom: "Tractions", primaires: ["dos"], secondaires: ["biceps"], materiel: "poids-du-corps", polyarticulaire: true },
  { id: "rowing-barre", nom: "Rowing à la barre", primaires: ["dos"], secondaires: ["biceps", "epaules"], materiel: "barre", polyarticulaire: true },
  { id: "rowing-haltere", nom: "Rowing à un bras", primaires: ["dos"], secondaires: ["biceps"], materiel: "halteres", polyarticulaire: true },
  { id: "tirage-vertical", nom: "Tirage vertical", primaires: ["dos"], secondaires: ["biceps"], materiel: "poulie", polyarticulaire: true },
  { id: "tirage-horizontal", nom: "Tirage horizontal", primaires: ["dos"], secondaires: ["biceps", "epaules"], materiel: "poulie", polyarticulaire: true },
  { id: "pull-over-poulie", nom: "Pull-over à la poulie", primaires: ["dos"], secondaires: [], materiel: "poulie", polyarticulaire: false },
  { id: "face-pull", nom: "Face pull", primaires: ["epaules"], secondaires: ["dos"], materiel: "poulie", polyarticulaire: false },
  { id: "souleve-de-terre", nom: "Soulevé de terre", primaires: ["ischios", "fessiers", "dos"], secondaires: ["quadriceps"], materiel: "barre", polyarticulaire: true },
  { id: "developpe-militaire", nom: "Développé militaire", primaires: ["epaules"], secondaires: ["triceps"], materiel: "barre", polyarticulaire: true },
  { id: "developpe-halteres-assis", nom: "Développé assis aux haltères", primaires: ["epaules"], secondaires: ["triceps"], materiel: "halteres", polyarticulaire: true },
  { id: "elevations-laterales", nom: "Élévations latérales", primaires: ["epaules"], secondaires: [], materiel: "halteres", polyarticulaire: false },
  { id: "elevations-laterales-poulie", nom: "Élévations latérales à la poulie", primaires: ["epaules"], secondaires: [], materiel: "poulie", polyarticulaire: false },
  { id: "oiseau", nom: "Oiseau aux haltères", primaires: ["epaules"], secondaires: ["dos"], materiel: "halteres", polyarticulaire: false },
  { id: "curl-barre", nom: "Curl à la barre", primaires: ["biceps"], secondaires: [], materiel: "barre", polyarticulaire: false },
  { id: "curl-halteres", nom: "Curl aux haltères", primaires: ["biceps"], secondaires: [], materiel: "halteres", polyarticulaire: false },
  { id: "curl-incline", nom: "Curl incliné", primaires: ["biceps"], secondaires: [], materiel: "halteres", polyarticulaire: false },
  { id: "curl-marteau", nom: "Curl marteau", primaires: ["biceps"], secondaires: [], materiel: "halteres", polyarticulaire: false },
  { id: "curl-poulie", nom: "Curl à la poulie", primaires: ["biceps"], secondaires: [], materiel: "poulie", polyarticulaire: false },
  { id: "extension-poulie", nom: "Extension à la poulie", primaires: ["triceps"], secondaires: [], materiel: "poulie", polyarticulaire: false },
  { id: "extension-poulie-nuque", nom: "Extension à la poulie au-dessus de la tête", primaires: ["triceps"], secondaires: [], materiel: "poulie", polyarticulaire: false },
  { id: "barre-au-front", nom: "Barre au front", primaires: ["triceps"], secondaires: [], materiel: "barre", polyarticulaire: false },
  { id: "extension-nuque-haltere", nom: "Extension nuque à l'haltère", primaires: ["triceps"], secondaires: [], materiel: "halteres", polyarticulaire: false },
  { id: "squat", nom: "Squat", primaires: ["quadriceps", "fessiers"], secondaires: ["ischios"], materiel: "barre", polyarticulaire: true },
  { id: "squat-avant", nom: "Squat avant", primaires: ["quadriceps"], secondaires: ["fessiers"], materiel: "barre", polyarticulaire: true },
  { id: "presse-cuisses", nom: "Presse à cuisses", primaires: ["quadriceps", "fessiers"], secondaires: [], materiel: "machine", polyarticulaire: true },
  { id: "fentes-halteres", nom: "Fentes aux haltères", primaires: ["quadriceps", "fessiers"], secondaires: ["ischios"], materiel: "halteres", polyarticulaire: true },
  { id: "squat-bulgare", nom: "Squat bulgare", primaires: ["quadriceps", "fessiers"], secondaires: [], materiel: "halteres", polyarticulaire: true },
  { id: "leg-extension", nom: "Leg extension", primaires: ["quadriceps"], secondaires: [], materiel: "machine", polyarticulaire: false },
  { id: "leg-curl-assis", nom: "Leg curl assis", primaires: ["ischios"], secondaires: [], materiel: "machine", polyarticulaire: false },
  { id: "leg-curl-allonge", nom: "Leg curl allongé", primaires: ["ischios"], secondaires: [], materiel: "machine", polyarticulaire: false },
  { id: "souleve-de-terre-roumain", nom: "Soulevé de terre roumain", primaires: ["ischios", "fessiers"], secondaires: ["dos"], materiel: "barre", polyarticulaire: true },
  { id: "hip-thrust", nom: "Hip thrust", primaires: ["fessiers"], secondaires: ["ischios"], materiel: "barre", polyarticulaire: true },
  { id: "mollets-debout", nom: "Mollets debout", primaires: ["mollets"], secondaires: [], materiel: "machine", polyarticulaire: false },
  { id: "mollets-assis", nom: "Mollets assis", primaires: ["mollets"], secondaires: [], materiel: "machine", polyarticulaire: false },
  { id: "crunch-poulie", nom: "Crunch à la poulie", primaires: ["abdominaux"], secondaires: [], materiel: "poulie", polyarticulaire: false },
  { id: "releve-de-jambes", nom: "Relevé de jambes suspendu", primaires: ["abdominaux"], secondaires: [], materiel: "poids-du-corps", polyarticulaire: false },
  { id: "roue-abdominale", nom: "Roue abdominale", primaires: ["abdominaux"], secondaires: [], materiel: "poids-du-corps", polyarticulaire: false },
  { id: "gainage-planche", nom: "Gainage planche", primaires: ["abdominaux"], secondaires: [], materiel: "poids-du-corps", polyarticulaire: false, unite: "s" },
  { id: "curl-poignets", nom: "Curl poignets", primaires: ["avant-bras"], secondaires: [], materiel: "halteres", polyarticulaire: false },
];

export const CATALOGUE_DU_CODE: CatalogueExercices = new Map(CATALOGUE.map((e) => [e.id, e]));

// Le catalogue d'un compte : le code d'abord, puis ses exercices personnels (leurs identifiants ne croisent jamais ceux du code).
export function catalogueAvec(perso: readonly Exercice[]): CatalogueExercices {
  return new Map([...CATALOGUE_DU_CODE, ...perso.map((e): [string, Exercice] => [e.id, e])]);
}

export function exercice(id: string, catalogue: CatalogueExercices = CATALOGUE_DU_CODE): Exercice | undefined {
  return catalogue.get(id);
}

export function exerciceConnu(id: string, catalogue: CatalogueExercices = CATALOGUE_DU_CODE): boolean {
  return catalogue.has(id);
}

// Un exercice absent du catalogue injecté est une erreur typée, jamais un exercice écarté en silence.
export function exerciceRequis(id: string, catalogue: CatalogueExercices): Exercice {
  const ex = catalogue.get(id);
  if (!ex) throw new AppError("not_found", `Exercice inconnu : ${id}`);
  return ex;
}

export const uniteDe = (ex: Exercice) => ex.unite ?? "reps";

export const LIBELLE_MUSCLE: Record<Exercice["primaires"][number], string> = {
  pectoraux: "Pectoraux",
  dos: "Dos",
  epaules: "Épaules",
  biceps: "Biceps",
  triceps: "Triceps",
  quadriceps: "Quadriceps",
  ischios: "Ischios",
  fessiers: "Fessiers",
  mollets: "Mollets",
  abdominaux: "Abdominaux",
  "avant-bras": "Avant-bras",
};

// « 82,5 kg » se lit par haltère, ou en lest ajouté au poids du corps.
export const LIBELLE_CHARGE: Record<Exercice["materiel"], string> = {
  barre: "barre comprise",
  halteres: "par haltère",
  machine: "à la machine",
  poulie: "à la poulie",
  "poids-du-corps": "de lest",
  autre: "au total",
};
