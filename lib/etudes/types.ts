// Ce que l'écran des études sait du compte. Aucune valeur n'est écrite en dur : tout sort du profil et des services de cible.
export interface ContexteEtudes {
  kcal: number;
  kcalReglee: boolean;
  bonusKcal: number;
  depenseKcal: number;
  proteinesG: number;
  proteinesReglees: boolean;
  poidsKg: number;
  poidsOrigine: "tendance" | "profil";
}

export interface LignePourToi {
  libelle: string;
  valeur: string;
  detail?: string;
}

export interface BlocPourToi {
  lignes: readonly LignePourToi[];
  lien: { href: string; libelle: string };
}

export type SegmentTexte = { type: "texte"; texte: string } | { type: "renvoi"; numero: number };

export interface EntreeSommaire {
  id: string;
  href: string;
  libelle: string;
  court: string;
}
