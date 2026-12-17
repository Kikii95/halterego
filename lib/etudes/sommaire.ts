import { ANCRE_REGLE, ANCRE_REPERES, ANCRE_SEANCES, ANCRE_SOURCES, type SectionEtudes } from "@/content/etudes";
import type { EntreeSommaire } from "./types";

// Le sommaire : l'intro, la règle, les dix sections, les séances à proposer, les sources. Les libellés courts servent aux
// pastilles du téléphone ; une section sans libellé court garde son titre.

const COURT: Readonly<Record<string, string>> = {
  [ANCRE_REPERES]: "Leviers",
  [ANCRE_REGLE]: "Ta règle",
  surplus: "Surplus",
  prot: "Protéines",
  volume: "Volume",
  freq: "Fréquence",
  echec: "Échec",
  charge: "Charges",
  tempo: "Tempo",
  repos: "Repos",
  superset: "Supersets",
  complements: "Compléments",
  [ANCRE_SEANCES]: "Séances",
  [ANCRE_SOURCES]: "Sources",
};

const TITRE_LEVIERS = "Ce que disent les études";
const TITRE_REGLE = "Ta règle des fourchettes";
const TITRE_SEANCES = "Séances à proposer";
const TITRE_SOURCES = "Sources";

function entree(id: string, libelle: string): EntreeSommaire {
  return { id, href: `#${id}`, libelle, court: COURT[id] ?? libelle };
}

export function entreesSommaire(sections: readonly SectionEtudes[]): EntreeSommaire[] {
  return [
    entree(ANCRE_REPERES, TITRE_LEVIERS),
    entree(ANCRE_REGLE, TITRE_REGLE),
    ...sections.map((s) => entree(s.ancre, s.titre)),
    entree(ANCRE_SEANCES, TITRE_SEANCES),
    entree(ANCRE_SOURCES, TITRE_SOURCES),
  ];
}
