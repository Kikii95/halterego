import { ENTRAINEMENT, VERSION_MAISON } from "@/core/constants";
import { nombre } from "@/lib/nutrition";
import type { Creneau, Etape, Proposition, SerieNotee, Unite } from "./types";

// Double progression : on monte les répétitions dans la fourchette, puis la charge quand toutes les séries
// touchent le haut, et on repart du bas. Ajouter des reps ou de la charge donne la même hypertrophie
// (Plotkin 2022, PeerJ 10:e14142). Règle appliquée à la dernière séance où l'exercice a été fait.

export const SOURCE_PROGRESSION = "Double progression · Plotkin D et al., PeerJ 2022;10:e14142.";

// Un exercice en secondes avance par paliers de 5 s (choix maison : une seconde de plus par séance serait
// sans effet), et ne monte jamais de charge : au haut de la fourchette on maintient.
const PAS_DUREE_S = ENTRAINEMENT.PAS_DUREE_S;

const kg = (n: number) => `${nombre(n, 2)} kg`;
const reps = (series: readonly SerieNotee[]) => series.map((s) => s.reps).join(" · ");

// Les séries de travail : celles faites à la charge la plus lourde de la séance (les échauffements sont ignorés).
function seriesDeTravail(series: readonly SerieNotee[]): { charge: number; series: SerieNotee[] } {
  const charge = Math.max(...series.map((s) => s.chargeKg));
  return { charge, series: series.filter((s) => s.chargeKg === charge) };
}

function premiere(creneau: Creneau, chargeDepart: number | null): Proposition {
  return {
    chargeKg: chargeDepart,
    repsCible: creneau.repsMin,
    motif: "premiere",
    etapes: [
      {
        nom: "Première fois",
        formule: `une charge que tu soulèves ${creneau.repsMin} fois proprement, 1 à 2 reps en réserve`,
        resultat: chargeDepart == null ? "à choisir" : kg(chargeDepart),
      },
    ],
  };
}

function monte(creneau: Creneau, charge: number, increment: number, derniere: Etape): Proposition {
  const nouvelle = charge + increment;
  return {
    chargeKg: nouvelle,
    repsCible: creneau.repsMin,
    motif: "monte",
    etapes: [
      derniere,
      { nom: "Règle", formule: `toutes les séries à ${creneau.repsMax} reps, le haut de la fourchette`, resultat: "charge +" },
      { nom: "Nouvelle charge", formule: `${nombre(charge, 2)} + ${nombre(increment, 2)}`, resultat: kg(nouvelle) },
      { nom: "Répétitions", formule: "on repart du bas de la fourchette", resultat: `${creneau.repsMin} reps` },
    ],
  };
}

function maintien(creneau: Creneau, charge: number, derniere: Etape): Proposition {
  return {
    chargeKg: charge,
    repsCible: creneau.repsMax,
    motif: "maintien",
    etapes: [
      derniere,
      { nom: "Règle", formule: `toutes les séries à ${creneau.repsMax} s, le haut de la fourchette`, resultat: "pas de charge en plus" },
      { nom: "Objectif", formule: `garder ${creneau.repsMax} s sur chaque série`, resultat: `${creneau.repsMax} s` },
    ],
  };
}

// À la maison, sans lest : la charge reste 0, on garde le haut de la fourchette.
function maintienSansLest(creneau: Creneau, derniere: Etape): Proposition {
  return {
    chargeKg: 0,
    repsCible: creneau.repsMax,
    motif: "maintien",
    etapes: [
      derniere,
      { nom: "Règle", formule: `toutes les séries à ${creneau.repsMax} reps, le haut de la fourchette`, resultat: "pas de charge en plus" },
      { nom: "Sans lest", formule: VERSION_MAISON.ETAPE_SANS_LEST, resultat: `${creneau.repsMax} reps` },
    ],
  };
}

export interface ReglesProposition {
  unite?: Unite;
  // Poids du corps à la maison : une charge de travail à 0 ne monte pas de 2,5 kg imaginaires.
  sansLest?: boolean;
}

export function proposer(
  creneau: Creneau,
  derniereSeance: readonly SerieNotee[],
  incrementKg: number,
  chargeDepart: number | null,
  regles: ReglesProposition = {},
): Proposition {
  const { unite = "reps", sansLest = false } = regles;
  if (derniereSeance.length === 0) return premiere(creneau, chargeDepart);
  const travail = seriesDeTravail(derniereSeance);
  const derniere: Etape = {
    nom: "Dernière séance",
    formule: `${kg(travail.charge)} × ${reps(travail.series)}`,
    resultat: `${travail.series.length} série${travail.series.length > 1 ? "s" : ""}`,
  };
  const toutesAuHaut =
    travail.series.length >= creneau.series && travail.series.every((s) => s.reps >= creneau.repsMax);
  if (toutesAuHaut && unite === "s") return maintien(creneau, travail.charge, derniere);
  if (toutesAuHaut && sansLest && travail.charge === 0) return maintienSansLest(creneau, derniere);
  if (toutesAuHaut) return monte(creneau, travail.charge, incrementKg, derniere);

  const plusFaible = Math.min(...travail.series.map((s) => s.reps));
  const consolide = plusFaible < creneau.repsMin;
  const pas = unite === "s" ? PAS_DUREE_S : 1;
  const mot = unite === "s" ? "s" : "reps";
  const repsCible = consolide ? creneau.repsMin : Math.min(creneau.repsMax, plusFaible + pas);
  return {
    chargeKg: travail.charge,
    repsCible,
    motif: consolide ? "consolide" : "progresse",
    etapes: [
      derniere,
      consolide
        ? { nom: "Règle", formule: `sous le bas de la fourchette (${creneau.repsMin})`, resultat: "même charge" }
        : { nom: "Règle", formule: `série la plus faible ${plusFaible} ${mot}, sous le haut (${creneau.repsMax})`, resultat: unite === "s" ? `${pas} s de plus` : "une rep de plus" },
      { nom: "Objectif", formule: `${kg(travail.charge)} × ${repsCible} sur chaque série`, resultat: `${repsCible} ${mot}` },
    ],
  };
}
