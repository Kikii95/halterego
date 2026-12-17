import { CALCUL_PAR_SECTION, SEUIL_PROTEINES_G_PAR_KG, type CalculEtude, type SectionEtudes } from "@/content/etudes";
import { ENTRAINEMENT, ETUDES_ECRAN } from "@/core/constants";
import { nombre, signe } from "@/lib/nutrition/format";
import type { BlocPourToi, ContexteEtudes, LignePourToi } from "./types";

// « Pour toi » : jamais le texte ni les chiffres du carnet (les conseils écrits dans le dossier lui-même, champ `conseils`, sont affichés à part). Une section n'a son bloc que si l'appli calcule quelque chose
// pour elle (content/etudes/calculs.ts) ; les valeurs sortent du profil, des cibles et des réglages de l'appli.

const { DECIMALES_G_PAR_KG, DECIMALES_POIDS_KG, ROUTE_PROFIL, ROUTE_PROGRAMME, ROUTE_SEANCE } = ETUDES_ECRAN;
const { MIN, MAX } = ENTRAINEMENT.VOLUME_CIBLE_SERIES;
const SECONDES_PAR_MINUTE = 60;

const origine = (reglee: boolean) => (reglee ? "réglée à la main" : "calculée");

export function duree(secondes: number): string {
  const minutes = Math.floor(secondes / SECONDES_PAR_MINUTE);
  const reste = secondes % SECONDES_PAR_MINUTE;
  if (minutes === 0) return `${reste} s`;
  return reste === 0 ? `${minutes} min` : `${minutes} min ${reste}`;
}

function cibleKcal(c: ContexteEtudes): BlocPourToi {
  const lignes: LignePourToi[] = [
    { libelle: "Cible du jour", valeur: `${nombre(c.kcal)} kcal`, detail: origine(c.kcalReglee) },
    { libelle: "Dépense retenue", valeur: `${nombre(c.depenseKcal)} kcal` },
    { libelle: "Écart à la dépense", valeur: `${signe(c.kcal - c.depenseKcal)} kcal` },
  ];
  if (c.bonusKcal > 0) lignes.push({ libelle: "Bonus jour de séance", valeur: `${signe(c.bonusKcal)} kcal` });
  return { lignes, lien: { href: ROUTE_PROFIL, libelle: "Régler ta cible" } };
}

export function rapportProteines(c: ContexteEtudes): number {
  return c.proteinesG / c.poidsKg;
}

function proteines(c: ContexteEtudes): BlocPourToi {
  const rapport = rapportProteines(c);
  const seuil = `${nombre(SEUIL_PROTEINES_G_PAR_KG, DECIMALES_G_PAR_KG)} g/kg`;
  return {
    lignes: [
      { libelle: "Cible du jour", valeur: `${nombre(c.proteinesG)} g`, detail: origine(c.proteinesReglees) },
      { libelle: c.poidsOrigine === "tendance" ? "Poids de ta tendance" : "Poids de ton profil", valeur: `${nombre(c.poidsKg, DECIMALES_POIDS_KG)} kg` },
      {
        libelle: "Rapport",
        valeur: `${nombre(rapport, DECIMALES_G_PAR_KG)} g/kg`,
        detail: rapport >= SEUIL_PROTEINES_G_PAR_KG ? `au-dessus du seuil de ${seuil}` : `sous le seuil de ${seuil}`,
      },
    ],
    lien: { href: ROUTE_PROFIL, libelle: "Régler tes protéines" },
  };
}

function series(): BlocPourToi {
  return {
    lignes: [{ libelle: "Repère de l'appli", valeur: `${MIN} à ${MAX} séries`, detail: "par muscle et par semaine" }],
    lien: { href: ROUTE_PROGRAMME, libelle: "Régler ton programme" },
  };
}

function repos(): BlocPourToi {
  const { ISOLATION, POLYARTICULAIRE, LOURD } = ENTRAINEMENT.REPOS_S;
  return {
    lignes: [
      { libelle: "Isolation", valeur: duree(ISOLATION) },
      { libelle: "Polyarticulaire", valeur: duree(POLYARTICULAIRE) },
      { libelle: `Lourd, ${ENTRAINEMENT.REPS_LOURDES_MAX} reps ou moins`, valeur: duree(LOURD) },
      { libelle: "Rallonge", valeur: `+${duree(ENTRAINEMENT.REPOS_AJOUT_S)}`, detail: "d'un geste, pendant le repos" },
    ],
    lien: { href: ROUTE_SEANCE, libelle: "Aller à la séance" },
  };
}

export function blocPourToi(section: SectionEtudes, contexte: ContexteEtudes | null): BlocPourToi | null {
  const calcul: CalculEtude | undefined = CALCUL_PAR_SECTION[section.id];
  if (!calcul) return null;
  if (calcul === "series") return series();
  if (calcul === "repos") return repos();
  if (!contexte) return null;
  return calcul === "cible-kcal" ? cibleKcal(contexte) : proteines(contexte);
}
