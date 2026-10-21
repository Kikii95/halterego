import { nombre } from "@/lib/nutrition";
import type { Creneau, Etape, Proposition, SerieNotee } from "./types";

// Double progression : on monte les répétitions dans la fourchette, puis la charge quand toutes les séries
// touchent le haut, et on repart du bas. Ajouter des reps ou de la charge donne la même hypertrophie
// (Plotkin 2022, PeerJ 10:e14142). Règle appliquée à la dernière séance où l'exercice a été fait.

export const SOURCE_PROGRESSION = "Double progression · Plotkin D et al., PeerJ 2022;10:e14142.";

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

export function proposer(
  creneau: Creneau,
  derniereSeance: readonly SerieNotee[],
  incrementKg: number,
  chargeDepart: number | null,
): Proposition {
  if (derniereSeance.length === 0) return premiere(creneau, chargeDepart);
  const travail = seriesDeTravail(derniereSeance);
  const derniere: Etape = {
    nom: "Dernière séance",
    formule: `${kg(travail.charge)} × ${reps(travail.series)}`,
    resultat: `${travail.series.length} série${travail.series.length > 1 ? "s" : ""}`,
  };
  const toutesAuHaut =
    travail.series.length >= creneau.series && travail.series.every((s) => s.reps >= creneau.repsMax);
  if (toutesAuHaut) return monte(creneau, travail.charge, incrementKg, derniere);

  const plusFaible = Math.min(...travail.series.map((s) => s.reps));
  const consolide = plusFaible < creneau.repsMin;
  const repsCible = consolide ? creneau.repsMin : Math.min(creneau.repsMax, plusFaible + 1);
  return {
    chargeKg: travail.charge,
    repsCible,
    motif: consolide ? "consolide" : "progresse",
    etapes: [
      derniere,
      consolide
        ? { nom: "Règle", formule: `sous le bas de la fourchette (${creneau.repsMin})`, resultat: "même charge" }
        : { nom: "Règle", formule: `série la plus faible ${plusFaible} reps, sous le haut (${creneau.repsMax})`, resultat: "une rep de plus" },
      { nom: "Objectif", formule: `${kg(travail.charge)} × ${repsCible} sur chaque série`, resultat: `${repsCible} reps` },
    ],
  };
}
