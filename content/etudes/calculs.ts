// Quel calcul de l'appli correspond à une section : les « Pour toi » du carnet citent des chiffres personnels écrits en
// dur (poids, kcal, séries), jamais affichés tels quels. Une section absente d'ici n'a aucun calcul dans l'appli : son
// bloc « Pour toi » n'est pas montré.
export type CalculEtude = "cible-kcal" | "proteines" | "series" | "repos";

export const CALCUL_PAR_SECTION: Readonly<Record<string, CalculEtude>> = {
  surplus: "cible-kcal",
  prot: "proteines",
  volume: "series",
  repos: "repos",
};

// Seuil des protéines (g par kg et par jour) : la ligne « Seuil utile » du tableau et le verdict de la section.
export const SEUIL_PROTEINES_G_PAR_KG = 1.6;

export type MentionRepere = "moins" | "environ" | "plus";

// Le tableau des protéines écrit une colonne « Pour 64 kg » : elle est recalculée sur le poids du compte (rapport g/kg de
// la colonne de gauche), ou retirée quand le compte n'a pas de poids.
export const COLONNE_POIDS = {
  section: "prot",
  colonne: 1,
  lignes: [
    { gParKg: 1.2, mention: "moins" },
    { gParKg: 1.6, mention: "environ" },
    { gParKg: 2, mention: "environ" },
    { gParKg: 2.2, mention: "plus" },
  ],
} as const satisfies {
  section: string;
  colonne: number;
  lignes: readonly { gParKg: number; mention: MentionRepere }[];
};
