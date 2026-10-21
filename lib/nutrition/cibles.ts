import { NUTRITION } from "@/core/constants";
import { nombre, signe } from "./format";
import { LIBELLE_ACTIVITE } from "./libelles";
import { metabolismeDeBase } from "./metabolisme";
import { repartirMacros } from "./macros";
import type { Cibles, EntreeNutrition, Etape, Objectif } from "./types";

// Cible calorique de départ.
// - Dépense = métabolisme de base × facteur d'activité (FAO/OMS/UNU 2001, facteurs usuels de McArdle).
//   Ce facteur n'est qu'un point de départ : la phase 5 le remplace par la dépense mesurée.
// - Écart quotidien = rythme visé (% du poids par semaine) × poids × 7 700 kcal/kg ÷ 7 (Wishnofsky 1958,
//   approximation retenue faute de mieux pour une cible de départ).
// - Rythmes plafonnés : perte ≤ 1 %/semaine (Helms et al., JISSN 2014;11:20), prise ≤ 0,5 %/semaine
//   (Iraki et al., Sports 2019;7(7):154).

const { ACTIVITE, RYTHME_DEFAUT_PCT, RYTHME_MAX_PERTE_PCT, RYTHME_MAX_PRISE_PCT, KCAL_PAR_KG_TISSU, JOURS_PAR_SEMAINE, POURCENT } = NUTRITION;

interface Rythme {
  pct: number;
  borne: boolean;
}

// Le rythme suit le sens de l'objectif et reste dans les plafonds de sécurité.
export function rythmeRetenu(objectif: Objectif, demande: number | null): Rythme {
  if (objectif === "maintien") return { pct: 0, borne: demande != null && demande !== 0 };
  const voulu = demande ?? RYTHME_DEFAUT_PCT[objectif];
  const min = objectif === "seche" ? -RYTHME_MAX_PERTE_PCT : 0;
  const max = objectif === "seche" ? 0 : RYTHME_MAX_PRISE_PCT;
  const pct = Math.min(max, Math.max(min, voulu));
  return { pct, borne: pct !== voulu };
}

export function ecartJournalier(rythmePct: number, poidsKg: number): number {
  return ((rythmePct / POURCENT) * poidsKg * KCAL_PAR_KG_TISSU) / JOURS_PAR_SEMAINE;
}

function alertes(c: { kcal: number; metabolismeBase: number; rythme: Rythme; glucidesG: number }): string[] {
  const liste: string[] = [];
  if (c.rythme.borne) liste.push(`Rythme ramené à ${signe(c.rythme.pct, 2)} % par semaine : c'est le plafond de sécurité.`);
  if (c.kcal < c.metabolismeBase) liste.push("La cible passe sous ton métabolisme de base. Un rythme plus doux est plus sûr ; ceci n'est pas un avis médical.");
  if (c.glucidesG === 0) liste.push("Protéines et lipides prennent toute la cible : il ne reste rien pour les glucides.");
  return liste;
}

// Dépense mesurée par le bilan du dimanche : elle remplace « métabolisme × activité » dans le calcul.
export interface DepenseRetenue {
  kcal: number;
  etapes: Etape[];
}

export function calculerCibles(e: EntreeNutrition, retenue?: DepenseRetenue): Cibles {
  const base = metabolismeDeBase(e);
  const facteur = ACTIVITE[e.activite];
  const depart = base.kcal * facteur;
  const depense = retenue?.kcal ?? depart;
  const rythme = rythmeRetenu(e.objectif, e.rythmePctSemaine);
  const ecart = ecartJournalier(rythme.pct, e.poidsKg);
  const kcal = Math.round(depense + ecart);
  const macros = repartirMacros(kcal, e.poidsKg, e.objectif);
  const etapesDepense = retenue?.etapes ?? [
    base.etape,
    {
      nom: "Dépense de départ",
      formule: `${nombre(base.kcal)} × ${nombre(facteur, 3)} (activité ${LIBELLE_ACTIVITE[e.activite].nom.toLowerCase()})`,
      resultat: `${nombre(depart)} kcal`,
    },
  ];
  const etapes = [
    ...etapesDepense,
    {
      nom: "Écart pour l'objectif",
      formule: rythme.pct === 0 ? "aucun (maintien)" : `${signe(rythme.pct, 2)} % × ${nombre(e.poidsKg, 1)} kg × ${nombre(KCAL_PAR_KG_TISSU)} kcal ÷ ${JOURS_PAR_SEMAINE}`,
      resultat: `${signe(ecart)} kcal`,
    },
    { nom: "Cible du jour", formule: `${nombre(depense)} ${signe(ecart)}`, resultat: `${nombre(kcal)} kcal` },
    ...macros.etapes,
  ];
  return {
    metabolismeBase: Math.round(base.kcal),
    formuleMetabolisme: base.formule,
    depenseDepart: Math.round(depart),
    depense: Math.round(depense),
    depenseMesuree: retenue != null,
    rythmePctSemaine: rythme.pct,
    rythmeBorne: rythme.borne,
    ecartJour: Math.round(ecart),
    kcal,
    proteinesG: macros.proteinesG,
    lipidesG: macros.lipidesG,
    glucidesG: macros.glucidesG,
    etapes,
    alertes: alertes({ kcal, metabolismeBase: base.kcal, rythme, glucidesG: macros.glucidesG }),
  };
}
