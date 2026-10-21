import { ENTRAINEMENT } from "@/core/constants";
import { nombre } from "@/lib/nutrition";
import { meilleureE1rm } from "./e1rm";
import type { Creneau, Proposition, SerieNotee } from "./types";

// Plateau et allègements.
// - Plateau : règle maison, aucune règle validée n'existe. 3 séances d'affilée sans gain de charge, de reps à la
//   charge de travail ni d'e1RM sur un exercice. Une charge de travail retombée sous 95 % de la précédente marque un
//   nouveau départ (séance allégée, reprise) : le compte repart de là.
// - Réponse : une séance allégée sur cet exercice (charge × 0,9), puis la double progression reprend.
// - Semaine allégée (deload) sur signal, pas à date fixe : stagnation sur plusieurs exercices ou fatigue déclarée,
//   volume divisé par deux à charge gardée (Bell L et al., Sports Med Open 2023;9:87, consensus Delphi). Limite de
//   sécurité maison : proposée d'office après 10 semaines d'entraînement sans.

export const SOURCE_PLATEAU = "Plateau : règle maison, réglable · semaine allégée : Bell et al., Sports Med Open 2023;9:87.";

interface Resume {
  charge: number;
  repsTravail: number;
  e1: number;
}

function resumer(series: readonly SerieNotee[]): Resume | null {
  if (series.length === 0) return null;
  const charge = Math.max(...series.map((s) => s.chargeKg));
  const repsTravail = series.filter((s) => s.chargeKg === charge).reduce((t, s) => t + s.reps, 0);
  return { charge, repsTravail, e1: meilleureE1rm(series) };
}

// Le meilleur état connu : charge de travail la plus lourde, reps à cette charge, e1RM.
function cumuler(meilleur: Resume | null, r: Resume): Resume {
  const charge = Math.max(meilleur?.charge ?? 0, r.charge);
  const repsConnues = meilleur?.charge === charge ? meilleur.repsTravail : 0;
  return {
    charge,
    repsTravail: r.charge === charge ? Math.max(repsConnues, r.repsTravail) : repsConnues,
    e1: Math.max(meilleur?.e1 ?? 0, r.e1),
  };
}

export interface Plateau {
  seancesSansGain: number;
  enPlateau: boolean;
  chargeTravail: number | null;
  meilleureE1rm: number;
}

// Séances de l'exercice, de la plus ancienne à la plus récente.
export function detecterPlateau(seances: readonly (readonly SerieNotee[])[]): Plateau {
  const resumes = seances.map(resumer).filter((r): r is Resume => r != null);
  const depart = resumes.reduce((d, r, i) => {
    const avant = resumes[i - 1];
    return avant && r.charge < avant.charge * ENTRAINEMENT.NOUVEAU_DEPART_PART ? i : d;
  }, 0);
  let meilleur: Resume | null = null;
  let sansGain = 0;
  for (const r of resumes.slice(depart)) {
    const gain = !meilleur || r.e1 > meilleur.e1 || r.charge > meilleur.charge || (r.charge === meilleur.charge && r.repsTravail > meilleur.repsTravail);
    sansGain = gain ? 0 : sansGain + 1;
    meilleur = cumuler(meilleur, r);
  }
  return {
    seancesSansGain: sansGain,
    enPlateau: sansGain >= ENTRAINEMENT.PLATEAU_SEANCES,
    chargeTravail: resumes.at(-1)?.charge ?? null,
    meilleureE1rm: meilleur?.e1 ?? 0,
  };
}

const kg = (n: number) => `${nombre(n, 2)} kg`;

export function seanceAllegee(creneau: Creneau, plateau: Plateau, incrementKg: number): Proposition {
  const charge = plateau.chargeTravail ?? 0;
  const allegee = Math.max(0, Math.floor((charge * ENTRAINEMENT.ALLEGEMENT_CHARGE) / incrementKg) * incrementKg);
  return {
    chargeKg: allegee,
    repsCible: creneau.repsMax,
    motif: "allege",
    etapes: [
      {
        nom: "Plateau",
        formule: `${plateau.seancesSansGain} séances sans gain de charge, de reps ni d'e1RM (meilleure : ${kg(plateau.meilleureE1rm)})`,
        resultat: "séance allégée",
      },
      { nom: "Charge allégée", formule: `${nombre(charge, 2)} × ${nombre(ENTRAINEMENT.ALLEGEMENT_CHARGE, 1)}, au pas de ${nombre(incrementKg, 2)} kg`, resultat: kg(allegee) },
      { nom: "Objectif", formule: "le haut de la fourchette sans forcer ; la progression repart de là", resultat: `${creneau.repsMax} reps` },
    ],
  };
}

export function seriesSemaineAllegee(series: number): number {
  return Math.max(1, Math.ceil(series * ENTRAINEMENT.SEMAINE_ALLEGEE_PART_SERIES));
}

export interface SignauxAllegement {
  plateaux: number;
  fatigue: boolean;
  semainesSansAllegement: number;
}

export interface PropositionAllegement {
  proposee: boolean;
  raisons: string[];
}

export function proposerSemaineAllegee(s: SignauxAllegement): PropositionAllegement {
  const { SEMAINE_ALLEGEE_PLATEAUX_MIN: plateauxMin, SEMAINE_ALLEGEE_MAX_SEMAINES: maxSemaines } = ENTRAINEMENT;
  const raisons: string[] = [];
  if (s.plateaux >= plateauxMin) raisons.push(`${s.plateaux} exercices en plateau`);
  if (s.fatigue) raisons.push("fatigue déclarée");
  if (s.semainesSansAllegement >= maxSemaines) raisons.push(`${s.semainesSansAllegement} semaines d'entraînement sans semaine allégée`);
  return { proposee: raisons.length > 0, raisons };
}
