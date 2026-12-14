import { COLONNE_POIDS, type MentionRepere, type RepereChiffre, type SectionEtudes } from "@/content/etudes";
import { ETUDES_ECRAN } from "@/core/constants";
import { nombre } from "@/lib/nutrition/format";
import type { ContexteEtudes } from "./types";

// Le tableau des protéines porte une colonne de grammes écrite pour le poids du carnet : elle est recalculée sur le poids
// du compte (tendance, sinon profil), ou retirée si le compte n'en a pas. Les autres tableaux ne contiennent rien de personnel.

const DEBUT: Record<MentionRepere, string> = { moins: "Moins de ", environ: "~", plus: "Plus de " };

export function grammesPour(poidsKg: number, gParKg: number, mention: MentionRepere): string {
  return `${DEBUT[mention]}${nombre(Math.round(poidsKg * gParKg))} g`;
}

function sansColonne(reperes: RepereChiffre, index: number): RepereChiffre {
  const retirer = <T>(liste: readonly T[]) => liste.filter((_, i) => i !== index);
  return {
    colonnes: retirer(reperes.colonnes),
    lignes: reperes.lignes.map((l) => ({ ...l, cellules: retirer(l.cellules) })),
  };
}

export function reperesDuCompte(section: SectionEtudes, contexte: ContexteEtudes | null): RepereChiffre {
  if (section.id !== COLONNE_POIDS.section) return section.reperes;
  if (!contexte) return sansColonne(section.reperes, COLONNE_POIDS.colonne);
  const { colonne, lignes } = COLONNE_POIDS;
  return {
    colonnes: section.reperes.colonnes.map((c, i) => (i === colonne ? `Pour ${nombre(contexte.poidsKg, ETUDES_ECRAN.DECIMALES_POIDS_KG)} kg` : c)),
    lignes: section.reperes.lignes.map((l, n) => {
      const regle = lignes[n];
      if (!regle) return l;
      return { ...l, cellules: l.cellules.map((c, i) => (i === colonne ? grammesPour(contexte.poidsKg, regle.gParKg, regle.mention) : c)) };
    }),
  };
}
