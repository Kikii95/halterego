import { MUSCLES_SUIVI, type PointProgression, type SemaineSuivi, type ZoneVolume } from "@/lib/training";
import type { JourRepas } from "@/lib/nutrition";
import type { ProgressionVue, SuiviRepasVue, SuiviSeances } from "@/lib/server/services/suivi.service";

// Données d'exemple des écrans de suivi (maquettes codées, jeux fictifs).

const AUJOURDHUI = "2026-12-14";
const MIN = 10;
const MAX = 20;
const zone = (n: number): ZoneVolume => (n < MIN ? "sous" : n > MAX ? "au-dessus" : "dans");
const lundi = (i: number) => new Date(Date.UTC(2026, 11, 14 - i * 7)).toISOString().slice(0, 10);

// Séries par muscle de la semaine i, plus légères quand on remonte, avec un muscle au-dessus du repère.
const BASE = [14, 17, 12, 9, 11, 3, 13, 6, 8, 5, 10];
const seriesMuscle = (i: number, k: number) => Math.max(0, (BASE[k] ?? 0) - (i % 3) * 3 + (i === 2 && k === 0 ? 8 : 0)) / (k === 9 ? 2 : 1);

function semaine(i: number): SemaineSuivi {
  const seances = i === 0 ? 2 : [4, 3, 4, 2, 4, 0, 3][i - 1] ?? 3;
  const tonnage = seances * 7800 + i * 140;
  return {
    lundi: lundi(i),
    seances,
    prevues: 4,
    series: seances * 17,
    tonnage,
    part: 0,
    muscles: MUSCLES_SUIVI.map((muscle, k) => ({ muscle, series: seriesMuscle(i, k), zone: zone(seriesMuscle(i, k)) })),
  };
}

const brutes = Array.from({ length: 8 }, (_, i) => semaine(i));
const plusLourde = Math.max(...brutes.map((s) => s.tonnage));

export const SUIVI_SEANCES: SuiviSeances = {
  aujourdHui: AUJOURDHUI,
  semaines: brutes.map((s) => ({ ...s, part: s.tonnage / plusLourde })),
  repereSeries: { min: MIN, max: MAX },
  exercices: [
    { id: "developpe-couche", nom: "Développé couché", unite: "reps" },
    { id: "squat", nom: "Squat", unite: "reps" },
    { id: "gainage", nom: "Gainage", unite: "s" },
  ],
};

const JOURS_SEANCES = ["2026-12-10", "2026-12-07", "2026-12-03", "2026-11-30", "2026-11-26", "2026-11-23", "2026-11-19", "2026-11-16"];
const E1RM = [101.3, 99.7, 99.7, 96.3, 97.5, 94.1, 92.7, 90.3];
const MEILLEURE_E1RM = 101.3;
const GAINS = [1.6, 0, 3.4, -1.2, 3.4, 1.4, 2.4, null];

export const PROGRESSION: ProgressionVue = {
  exercice: { id: "developpe-couche", nom: "Développé couché", unite: "reps" },
  points: JOURS_SEANCES.map((jour, i): PointProgression => ({
    seanceId: `00000000-0000-4000-8000-00000000000${i}`,
    jour,
    series: 4,
    meilleureChargeKg: 80 + (E1RM.length - i) * 0.5,
    meilleureSerie: { chargeKg: 80 + (E1RM.length - i) * 0.5, reps: i === 0 ? 5 : 6 },
    e1rmKg: E1RM[i] ?? null,
    dureeMaxS: null,
    ecart: GAINS[i] ?? null,
    part: (E1RM[i] ?? 0) / MEILLEURE_E1RM,
    record: i === 0,
  })),
  meilleureChargeKg: 83.5,
  meilleureE1rmKg: 101.3,
  meilleureDureeS: null,
};

const saisi = (jour: string, kcal: number, proteinesG: number, partiel = false): JourRepas => ({
  jour,
  saisi: true,
  lignes: 6,
  kcal,
  proteinesG,
  macrosPartielles: partiel,
});
const vide = (jour: string): JourRepas => ({ jour, saisi: false, lignes: 0, kcal: null, proteinesG: null, macrosPartielles: false });

const JOURS = [
  saisi("2026-12-08", 2480, 168),
  saisi("2026-12-09", 2210, 152, true),
  vide("2026-12-10"),
  saisi("2026-12-11", 2640, 171),
  saisi("2026-12-12", 1980, 139),
  vide("2026-12-13"),
  saisi("2026-12-14", 1320, 96),
];

export const SUIVI_REPAS: SuiviRepasVue = {
  periode: "7j",
  aujourdHui: AUJOURDHUI,
  mois: null,
  jours: JOURS,
  moyenne: { kcal: 2126, proteinesG: 145.2, joursSaisis: 5, joursTotal: 7, joursPartiels: 1 },
};

const joursDuMois = Array.from({ length: 14 }, (_, i) => `2026-12-${String(i + 1).padStart(2, "0")}`);
const MOIS_KCAL = [2300, 2450, 0, 2100, 2520, 2380, 0, 2290, 2410, 2150, 0, 2600, 2230, 1900];

export const SUIVI_REPAS_MOIS: SuiviRepasVue = {
  ...SUIVI_REPAS,
  periode: "mois",
  mois: "2026-12",
  jours: joursDuMois.map((jour, i) => ((MOIS_KCAL[i] ?? 0) > 0 ? saisi(jour, MOIS_KCAL[i] ?? 0, (MOIS_KCAL[i] ?? 0) / 15.5, i === 3) : vide(jour))),
  moyenne: { kcal: 2327, proteinesG: 150, joursSaisis: 11, joursTotal: 14, joursPartiels: 1 },
};
