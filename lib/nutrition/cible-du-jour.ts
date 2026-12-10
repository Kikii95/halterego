import { CIBLE_MANUELLE, NUTRITION } from "@/core/constants";
import { nombre, signe } from "./format";
import { repartirMacros } from "./macros";
import type { Cibles, CibleDuJour, EntreeNutrition, Etape, ReglageCible } from "./types";

// Cible du jour (ADR-0005 § 3, décision de Killian du 10/12/2026) : calculée par défaut, réglable à la main.
// Le bonus des jours de séance ne s'ajoute qu'à une base réglée à la main : la dépense mesurée de la cible
// calculée inclut déjà les jours d'entraînement, un bonus la compterait deux fois.
// Les valeurs hors bornes (CIBLE_MANUELLE) sont ramenées à la borne avec une alerte ; la saisie, elle, les refuse
// dans la validation du profil.

const { KCAL_PAR_G } = NUTRITION;

function borner(valeur: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, Math.round(valeur)));
}

function glucidesDuReste(kcal: number, proteinesG: number, lipidesG: number): number {
  const reste = kcal - proteinesG * KCAL_PAR_G.PROTEINES - lipidesG * KCAL_PAR_G.LIPIDES;
  return Math.max(0, Math.round(reste / KCAL_PAR_G.GLUCIDES));
}

interface Reglees {
  base: number;
  bonus: number;
  proteinesG: number;
  alertes: string[];
}

function lireReglage(calculee: Cibles, reglage: ReglageCible, jourDeSeance: boolean): Reglees {
  const alertes: string[] = [];
  let base = calculee.kcal;
  if (reglage.kcalManuelle != null) {
    base = borner(reglage.kcalManuelle, CIBLE_MANUELLE.KCAL_MIN, CIBLE_MANUELLE.KCAL_MAX);
    if (base !== reglage.kcalManuelle) alertes.push(`Cible réglée à la main ramenée à ${nombre(base)} kcal : c'est la borne autorisée.`);
  }
  let proteinesG = calculee.proteinesG;
  if (reglage.proteinesManuellesG != null) {
    proteinesG = borner(reglage.proteinesManuellesG, CIBLE_MANUELLE.PROTEINES_MIN_G, CIBLE_MANUELLE.PROTEINES_MAX_G);
    if (proteinesG !== reglage.proteinesManuellesG) alertes.push(`Protéines réglées à la main ramenées à ${proteinesG} g : c'est la borne autorisée.`);
  }
  const demande = reglage.kcalManuelle != null && jourDeSeance ? (reglage.bonusSeanceKcal ?? 0) : 0;
  const bonus = borner(demande, CIBLE_MANUELLE.BONUS_MIN_KCAL, CIBLE_MANUELLE.BONUS_MAX_KCAL);
  if (bonus !== demande) alertes.push(`Bonus de séance ramené à ${nombre(bonus)} kcal : c'est la borne autorisée.`);
  return { base, bonus, proteinesG, alertes };
}

interface Retenue {
  kcal: number;
  proteinesG: number;
  lipidesG: number;
  glucidesG: number;
}

function etapesManuelles(r: Reglees, retenue: Retenue, proteinesReglees: boolean): Etape[] {
  const { kcal, proteinesG, lipidesG, glucidesG } = retenue;
  const etapes: Etape[] = [{ nom: "Base réglée à la main", formule: "valeur saisie", resultat: `${nombre(r.base)} kcal` }];
  if (r.bonus > 0) etapes.push({ nom: "Bonus jour de séance", formule: `${nombre(r.base)} ${signe(r.bonus)}`, resultat: `${nombre(kcal)} kcal` });
  etapes.push({ nom: "Cible du jour", formule: `${nombre(kcal)} kcal`, resultat: `${nombre(kcal)} kcal` });
  etapes.push({ nom: "Protéines", formule: proteinesReglees ? "réglées à la main" : "calculées", resultat: `${proteinesG} g` });
  etapes.push({ nom: "Lipides", formule: `recalculés sur ${nombre(kcal)} kcal`, resultat: `${lipidesG} g` });
  etapes.push({
    nom: "Glucides",
    formule: `(${nombre(kcal)} − ${proteinesG} × ${KCAL_PAR_G.PROTEINES} − ${lipidesG} × ${KCAL_PAR_G.LIPIDES}) ÷ ${KCAL_PAR_G.GLUCIDES}`,
    resultat: `${glucidesG} g`,
  });
  return etapes;
}

export function cibleDuJour(calculee: Cibles, reglage: ReglageCible, jourDeSeance: boolean, entree: EntreeNutrition): CibleDuJour {
  if (reglage.kcalManuelle == null && reglage.proteinesManuellesG == null) {
    return { ...calculee, source: "calculee", bonusKcal: 0, cibleCalculeeKcal: calculee.kcal };
  }
  const r = lireReglage(calculee, reglage, jourDeSeance);
  const kcal = r.base + r.bonus;
  const lipidesG = repartirMacros(kcal, entree.poidsKg, entree.objectif).lipidesG;
  const glucidesG = glucidesDuReste(kcal, r.proteinesG, lipidesG);
  const alertes = [...r.alertes];
  if (kcal < calculee.metabolismeBase) alertes.push("La cible passe sous ton métabolisme de base. Ceci n'est pas un avis médical.");
  if (glucidesG === 0) alertes.push("Protéines et lipides prennent toute la cible : il ne reste rien pour les glucides.");
  const retenue = { kcal, proteinesG: r.proteinesG, lipidesG, glucidesG };
  return {
    ...calculee,
    ...retenue,
    etapes: etapesManuelles(r, retenue, reglage.proteinesManuellesG != null),
    alertes,
    source: "manuelle",
    bonusKcal: r.bonus,
    cibleCalculeeKcal: calculee.kcal,
  };
}
