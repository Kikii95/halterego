import { BILAN, NUTRITION, TIME } from "@/core/constants";
import { nombre, signe } from "./format";
import { decalerJour, ecartJours, joursEntre } from "./jours";
import type { Pesee } from "./tendance";
import type { Etape } from "./types";

// Dépense mesurée : ce qui entre (le journal) moins ce qui s'est stocké (la pente du poids × 7 700 kcal/kg),
// le principe de MacroFactor (macrofactor.com/macrofactors-algorithms-and-core-philosophy).
// Calcul : on retire du poids de chaque matin les apports cumulés depuis le début de la fenêtre (÷ 7 700), puis la
// droite des moindres carrés donne la dépense. Les jours non notés prennent l'apport moyen des jours notés.
// Pas de mesure sans assez de données : l'app le dit au lieu d'inventer.

const { KCAL_PAR_KG_TISSU } = NUTRITION;
const { FENETRE_MIN_JOURS, FENETRE_MAX_JOURS, PESEES_MIN_PAR_SEMAINE, JOURS_NOTES_MIN_PAR_SEMAINE } = BILAN;
const SEMAINE = TIME.DAYS_PER_WEEK;

export interface DonneesDepense {
  // Dernier jour pris en compte (la veille du bilan : le jour même n'est pas fini).
  jusquA: string;
  pesees: readonly Pesee[];
  // kcal notées par jour.
  apports: ReadonlyMap<string, number>;
  // En dessous, le jour n'est pas compté comme noté (repas visiblement oubliés).
  seuilJourNoteKcal: number;
}

interface Comptes {
  jours: number;
  nbPesees: number;
  nbJoursNotes: number;
}

export type MesureDepense =
  | (Comptes & { mesuree: true; kcal: number; apportMoyen: number; penteKgSemaine: number; etapes: Etape[] })
  | (Comptes & { mesuree: false; raison: string });

// Pente de la droite des moindres carrés.
export function pente(points: readonly (readonly [number, number])[]): number {
  const n = points.length;
  const mx = points.reduce((s, [x]) => s + x, 0) / n;
  const my = points.reduce((s, [, y]) => s + y, 0) / n;
  const num = points.reduce((s, [x, y]) => s + (x - mx) * (y - my), 0);
  const den = points.reduce((s, [x]) => s + (x - mx) ** 2, 0);
  return den === 0 ? 0 : num / den;
}

function manque(d: DonneesDepense, jours: string[], pesees: readonly Pesee[], notes: string[]): string | null {
  const n = jours.length;
  const peseesMin = Math.ceil((n * PESEES_MIN_PAR_SEMAINE) / SEMAINE);
  const notesMin = Math.ceil((n * JOURS_NOTES_MIN_PAR_SEMAINE) / SEMAINE);
  const notesSemaine = notes.filter((j) => j > decalerJour(d.jusquA, -SEMAINE)).length;
  if (pesees.length < peseesMin) return `${pesees.length} pesées sur ${n} jours : il en faut ${peseesMin} (${PESEES_MIN_PAR_SEMAINE} par semaine).`;
  if (notes.length < notesMin) return `${notes.length} jours notés sur ${n} : il en faut ${notesMin} (${JOURS_NOTES_MIN_PAR_SEMAINE} sur 7).`;
  if (notesSemaine < JOURS_NOTES_MIN_PAR_SEMAINE) return `${notesSemaine} jours notés sur les 7 derniers : il en faut ${JOURS_NOTES_MIN_PAR_SEMAINE}.`;
  return null;
}

function mesurer(d: DonneesDepense, jours: string[], pesees: readonly Pesee[], notes: string[]) {
  const sommeNotee = notes.reduce((s, j) => s + (d.apports.get(j) ?? 0), 0);
  const apportMoyen = sommeNotee / notes.length;
  const poids = new Map(pesees.map((p) => [p.jour, p.kg]));
  const points: [number, number][] = [];
  let cumul = 0;
  jours.forEach((jour, i) => {
    const kg = poids.get(jour);
    if (kg != null) points.push([i, kg - cumul / KCAL_PAR_KG_TISSU]);
    const apport = d.apports.get(jour) ?? 0;
    cumul += apport >= d.seuilJourNoteKcal ? apport : apportMoyen;
  });
  const kcal = -pente(points) * KCAL_PAR_KG_TISSU;
  return { kcal, apportMoyen, sommeNotee, penteJour: (apportMoyen - kcal) / KCAL_PAR_KG_TISSU };
}

export function mesurerDepense(d: DonneesDepense): MesureDepense {
  const pesees = d.pesees.filter((p) => p.jour <= d.jusquA);
  const premiere = pesees.reduce<string | null>((min, p) => (min == null || p.jour < min ? p.jour : min), null);
  const historique = premiere ? ecartJours(premiere, d.jusquA) + 1 : 0;
  const n = Math.min(historique, FENETRE_MAX_JOURS);
  const jours = n > 0 ? joursEntre(decalerJour(d.jusquA, 1 - n), d.jusquA) : [];
  const dansFenetre = pesees.filter((p) => jours.includes(p.jour));
  const notes = jours.filter((j) => (d.apports.get(j) ?? 0) >= d.seuilJourNoteKcal);
  const comptes: Comptes = { jours: n, nbPesees: dansFenetre.length, nbJoursNotes: notes.length };
  if (historique < FENETRE_MIN_JOURS) {
    const raison = premiere
      ? `${historique} jours de pesées : la mesure demande ${FENETRE_MIN_JOURS} jours.`
      : "Aucune pesée pour l'instant.";
    return { ...comptes, mesuree: false, raison };
  }
  const raison = manque(d, jours, dansFenetre, notes);
  if (raison) return { ...comptes, mesuree: false, raison };
  const m = mesurer(d, jours, dansFenetre, notes);
  const kcal = Math.round(m.kcal);
  return {
    ...comptes,
    mesuree: true,
    kcal,
    apportMoyen: Math.round(m.apportMoyen),
    penteKgSemaine: m.penteJour * SEMAINE,
    etapes: [
      { nom: "Apport moyen", formule: `${nombre(m.sommeNotee)} kcal ÷ ${notes.length} jours notés`, resultat: `${nombre(m.apportMoyen)} kcal` },
      {
        nom: "Évolution du poids",
        formule: `droite sur ${dansFenetre.length} pesées en ${n} jours, apports déduits jour par jour`,
        resultat: `${signe(m.penteJour * SEMAINE, 2)} kg/sem.`,
      },
      {
        nom: "Dépense mesurée",
        formule: `${nombre(m.apportMoyen)} − (${signe(m.penteJour, 3)} kg/j × ${nombre(KCAL_PAR_KG_TISSU)})`,
        resultat: `${nombre(kcal)} kcal`,
      },
    ],
  };
}
