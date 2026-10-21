import type { Creneau, Programme } from "./types";

// Les trois programmes du MVP. Volume visé : 10 à 20 séries par muscle et par semaine (Schoenfeld 2017,
// J Sports Sci 35:1073 ; Pelland 2024, SportRxiv 537), vérifié par les tests (volume.ts). Fourchettes de
// répétitions larges, faites pour la double progression (progression.ts).

const c = (exerciceId: string, series: number, repsMin: number, repsMax: number): Creneau => ({
  exerciceId,
  series,
  repsMin,
  repsMax,
});

export const PROGRAMMES: readonly Programme[] = [
  {
    id: "full-body-3",
    nom: "Full body",
    description: "Tout le corps à chaque séance, trois séances différentes. Le plus simple à tenir.",
    seancesParSemaine: 3,
    jours: [
      {
        id: "a",
        nom: "Séance A",
        creneaux: [
          c("squat", 3, 6, 10),
          c("developpe-couche", 4, 6, 10),
          c("rowing-barre", 3, 8, 12),
          c("leg-curl-assis", 4, 10, 15),
          c("elevations-laterales", 3, 12, 20),
          c("curl-halteres", 2, 10, 15),
        ],
      },
      {
        id: "b",
        nom: "Séance B",
        creneaux: [
          c("souleve-de-terre-roumain", 3, 8, 12),
          c("developpe-militaire", 3, 6, 10),
          c("tractions", 4, 6, 12),
          c("developpe-incline-halteres", 3, 8, 12),
          c("presse-cuisses", 4, 10, 15),
          c("extension-poulie", 3, 10, 15),
        ],
      },
      {
        id: "c",
        nom: "Séance C",
        creneaux: [
          c("squat-bulgare", 3, 8, 12),
          c("dips", 3, 6, 12),
          c("tirage-horizontal", 3, 8, 12),
          c("hip-thrust", 3, 8, 12),
          c("elevations-laterales-poulie", 3, 12, 20),
          c("curl-marteau", 3, 10, 15),
        ],
      },
    ],
  },
  {
    id: "haut-bas-4",
    nom: "Haut / bas",
    description: "Haut du corps puis jambes, deux fois par semaine. Plus de volume, séances plus courtes.",
    seancesParSemaine: 4,
    jours: [
      {
        id: "haut-a",
        nom: "Haut A",
        creneaux: [
          c("developpe-couche", 4, 6, 10),
          c("rowing-barre", 4, 6, 10),
          c("developpe-halteres-assis", 3, 8, 12),
          c("tirage-vertical", 3, 8, 12),
          c("curl-barre", 3, 8, 12),
          c("extension-poulie", 3, 10, 15),
        ],
      },
      {
        id: "bas-a",
        nom: "Bas A",
        creneaux: [
          c("squat", 4, 6, 10),
          c("souleve-de-terre-roumain", 3, 8, 12),
          c("leg-extension", 3, 10, 15),
          c("leg-curl-allonge", 3, 10, 15),
          c("mollets-debout", 4, 8, 12),
          c("crunch-poulie", 3, 10, 15),
        ],
      },
      {
        id: "haut-b",
        nom: "Haut B",
        creneaux: [
          c("developpe-incline-halteres", 4, 8, 12),
          c("tractions", 4, 6, 12),
          c("elevations-laterales", 4, 12, 20),
          c("tirage-horizontal", 3, 8, 12),
          c("ecarte-poulie", 2, 12, 15),
          c("curl-incline", 3, 10, 15),
          c("barre-au-front", 3, 8, 12),
        ],
      },
      {
        id: "bas-b",
        nom: "Bas B",
        creneaux: [
          c("presse-cuisses", 4, 8, 12),
          c("hip-thrust", 3, 8, 12),
          c("squat-bulgare", 3, 8, 12),
          c("leg-curl-assis", 3, 10, 15),
          c("mollets-assis", 4, 10, 15),
          c("releve-de-jambes", 3, 8, 15),
        ],
      },
    ],
  },
  {
    id: "ppl-6",
    nom: "Push / pull / legs",
    description: "Poussée, tirage, jambes, deux tours par semaine. Le plus de volume, pour qui s'entraîne presque chaque jour.",
    seancesParSemaine: 6,
    jours: [
      {
        id: "push",
        nom: "Push",
        creneaux: [
          c("developpe-couche", 3, 6, 10),
          c("developpe-halteres-assis", 3, 8, 12),
          c("developpe-incline-halteres", 2, 8, 12),
          c("elevations-laterales", 2, 12, 20),
          c("extension-poulie-nuque", 3, 10, 15),
        ],
      },
      {
        id: "pull",
        nom: "Pull",
        creneaux: [
          c("tractions", 3, 6, 12),
          c("rowing-haltere", 3, 8, 12),
          c("face-pull", 2, 12, 20),
          c("curl-barre", 2, 8, 12),
          c("curl-marteau", 2, 10, 15),
        ],
      },
      {
        id: "legs",
        nom: "Legs",
        creneaux: [
          c("squat", 3, 6, 10),
          c("souleve-de-terre-roumain", 3, 8, 12),
          c("leg-extension", 2, 10, 15),
          c("leg-curl-assis", 2, 10, 15),
          c("mollets-debout", 3, 8, 12),
        ],
      },
    ],
  },
];

const PAR_ID = new Map(PROGRAMMES.map((p) => [p.id, p]));

export function programme(id: string): Programme | undefined {
  return PAR_ID.get(id);
}

export function jourDe(prog: Programme, jourId: string) {
  return prog.jours.find((j) => j.id === jourId);
}
