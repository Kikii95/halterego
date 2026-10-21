import { BILAN, NUTRITION, TIME } from "@/core/constants";
import { calculerCibles } from "./cibles";
import { mesurerDepense, type MesureDepense } from "./depense";
import { nombre, signe } from "./format";
import { decalerJour } from "./jours";
import { tendance, variationTendance, type Pesee, type PointTendance } from "./tendance";
import type { Cibles, EntreeNutrition, Etape } from "./types";

// Le bilan du dimanche : tendance du poids, dépense mesurée, nouvelle cible, et la même chose dite en clair.
// La dépense retenue ne bouge que de ±200 kcal d'un bilan à l'autre (règle maison, annoncée dans l'app) :
// une semaine d'eau ou de sel ne doit pas faire sauter la cible.

const { AJUSTEMENT_MAX_KCAL, COURBE_JOURS, JOUR_NOTE_PART_MIN_CIBLE } = BILAN;
const { POURCENT } = NUTRITION;

export interface DepenseReference {
  kcal: number;
  // D'où elle vient, pour le calcul affiché (« bilan du 12/10 », « dépense de départ »).
  origine: string;
}

export interface EntreeBilan {
  // Le dimanche du bilan : les données vont jusqu'à la veille.
  jour: string;
  pesees: readonly Pesee[];
  apports: ReadonlyMap<string, number>;
  profil: EntreeNutrition;
  precedente: DepenseReference;
  cibleActuelleKcal: number;
}

export interface BilanHebdo {
  jour: string;
  courbe: PointTendance[];
  tendanceKg: number | null;
  variationSemaineKg: number | null;
  variationSemainePct: number | null;
  mesure: MesureDepense;
  depenseRetenue: number;
  etapesDepense: Etape[];
  cibles: Cibles;
  explication: string[];
}

function retenir(mesure: MesureDepense, precedente: DepenseReference): { kcal: number; etapes: Etape[] } {
  if (!mesure.mesuree) {
    const kcal = Math.round(precedente.kcal);
    return { kcal, etapes: [{ nom: "Dépense retenue", formule: `inchangée (${precedente.origine})`, resultat: `${nombre(kcal)} kcal` }] };
  }
  const ecart = mesure.kcal - precedente.kcal;
  const borne = Math.max(-AJUSTEMENT_MAX_KCAL, Math.min(AJUSTEMENT_MAX_KCAL, ecart));
  const kcal = Math.round(precedente.kcal + borne);
  const formule = borne === ecart
    ? `la mesure (${precedente.origine} : ${nombre(precedente.kcal)})`
    : `${nombre(precedente.kcal)} ${signe(borne)} (${precedente.origine}, écart plafonné à ±${AJUSTEMENT_MAX_KCAL} par bilan)`;
  return { kcal, etapes: [...mesure.etapes, { nom: "Dépense retenue", formule, resultat: `${nombre(kcal)} kcal` }] };
}

function phraseTendance(b: Pick<BilanHebdo, "tendanceKg" | "variationSemaineKg" | "variationSemainePct">, visePct: number): string {
  if (b.tendanceKg == null) return "Pas encore de pesée : la tendance démarre à la première.";
  const debut = `À la veille du bilan, ta tendance était à ${nombre(b.tendanceKg, 1)} kg`;
  if (b.variationSemaineKg == null || b.variationSemainePct == null) return `${debut} ; il faut une semaine de pesées pour voir le rythme.`;
  return `${debut}, ${signe(b.variationSemaineKg, 2)} kg en 7 jours (${signe(b.variationSemainePct, 2)} % ; visé : ${signe(visePct, 2)} %).`;
}

function phraseDepense(mesure: MesureDepense, retenue: number, precedente: DepenseReference): string {
  if (!mesure.mesuree) return `Dépense non mesurée cette semaine : ${mesure.raison} Elle reste à ${nombre(retenue)} kcal (${precedente.origine}).`;
  const semaines = Math.round(mesure.jours / TIME.DAYS_PER_WEEK);
  const base = `Tu dépenses environ ${nombre(mesure.kcal)} kcal par jour, mesuré sur ${semaines} semaine${semaines > 1 ? "s" : ""} de journal et de pesées.`;
  return retenue === mesure.kcal ? base : `${base} La cible avance par paliers : ${nombre(retenue)} kcal retenues cette semaine.`;
}

function phraseCible(kcal: number, actuelle: number): string {
  const ecart = kcal - actuelle;
  if (ecart === 0) return `Ta cible reste à ${nombre(kcal)} kcal.`;
  return `Nouvelle cible : ${nombre(kcal)} kcal par jour (${signe(ecart)} kcal par rapport à aujourd'hui).`;
}

export function bilanHebdo(e: EntreeBilan): BilanHebdo {
  const veille = decalerJour(e.jour, -1);
  const pesees = e.pesees.filter((p) => p.jour <= veille);
  const points = tendance(pesees);
  const derniere = points.at(-1) ?? null;
  const variation = variationTendance(points, TIME.DAYS_PER_WEEK);
  const mesure = mesurerDepense({
    jusquA: veille,
    pesees,
    apports: e.apports,
    seuilJourNoteKcal: e.cibleActuelleKcal * JOUR_NOTE_PART_MIN_CIBLE,
  });
  const retenue = retenir(mesure, e.precedente);
  const poidsKg = derniere?.tendanceKg ?? e.profil.poidsKg;
  const cibles = calculerCibles({ ...e.profil, poidsKg }, retenue);
  const resume = {
    tendanceKg: derniere?.tendanceKg ?? null,
    variationSemaineKg: variation,
    variationSemainePct: variation != null && derniere ? (variation / (derniere.tendanceKg - variation)) * POURCENT : null,
  };
  return {
    jour: e.jour,
    courbe: points.slice(-COURBE_JOURS),
    ...resume,
    mesure,
    depenseRetenue: retenue.kcal,
    etapesDepense: retenue.etapes,
    cibles,
    explication: [
      phraseTendance(resume, cibles.rythmePctSemaine),
      phraseDepense(mesure, retenue.kcal, e.precedente),
      phraseCible(cibles.kcal, e.cibleActuelleKcal),
      ...cibles.alertes,
    ],
  };
}
