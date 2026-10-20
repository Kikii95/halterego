import { NUTRITION } from "@/core/constants";
import { nombre } from "./format";
import type { Etape, Objectif } from "./types";

// Répartition des macros.
// - Protéines : 1,6 à 2,2 g/kg pour la prise de muscle (Morton et al., Br J Sports Med 2018;52:376-84) ;
//   2,2 g/kg en sèche pour préserver la masse maigre (Helms et al., JISSN 2014;11:20).
// - Lipides : 25 % des kcal, jamais sous 0,6 g/kg (Iraki et al., Sports 2019;7(7):154).
// - Glucides : le reste.

const { KCAL_PAR_G, PROTEINES_G_KG, LIPIDES_PART_MIN, LIPIDES_G_KG_MIN, POURCENT } = NUTRITION;

export interface Macros {
  proteinesG: number;
  lipidesG: number;
  glucidesG: number;
  etapes: Etape[];
}

export function repartirMacros(kcal: number, poidsKg: number, objectif: Objectif): Macros {
  const gkg = PROTEINES_G_KG[objectif];
  const proteinesG = Math.round(gkg * poidsKg);
  const lipidesParPart = (LIPIDES_PART_MIN * kcal) / KCAL_PAR_G.LIPIDES;
  const lipidesPlancher = LIPIDES_G_KG_MIN * poidsKg;
  const lipidesG = Math.round(Math.max(lipidesParPart, lipidesPlancher));
  const reste = kcal - proteinesG * KCAL_PAR_G.PROTEINES - lipidesG * KCAL_PAR_G.LIPIDES;
  const glucidesG = Math.max(0, Math.round(reste / KCAL_PAR_G.GLUCIDES));
  const lipidesFormule = lipidesParPart >= lipidesPlancher
    ? `${LIPIDES_PART_MIN * POURCENT} % × ${nombre(kcal)} kcal ÷ ${KCAL_PAR_G.LIPIDES}`
    : `${nombre(LIPIDES_G_KG_MIN, 1)} g × ${nombre(poidsKg, 1)} kg (plancher)`;
  return {
    proteinesG,
    lipidesG,
    glucidesG,
    etapes: [
      { nom: "Protéines", formule: `${nombre(gkg, 1)} g × ${nombre(poidsKg, 1)} kg`, resultat: `${proteinesG} g` },
      { nom: "Lipides", formule: lipidesFormule, resultat: `${lipidesG} g` },
      {
        nom: "Glucides",
        formule: `(${nombre(kcal)} − ${proteinesG} × ${KCAL_PAR_G.PROTEINES} − ${lipidesG} × ${KCAL_PAR_G.LIPIDES}) ÷ ${KCAL_PAR_G.GLUCIDES}`,
        resultat: `${glucidesG} g`,
      },
    ],
  };
}
