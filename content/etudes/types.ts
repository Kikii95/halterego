export type NiveauPreuve = "solide" | "moyen" | "faible" | "variable";

export type TonAvis = "recommande" | "second_choix" | "a_eviter";

export interface SourceEtude {
  numero: number;
  auteurs: string;
  annee: number | null;
  titre: string;
  editeur: string;
  lien: string;
}

export interface LigneRepere {
  cellules: readonly string[];
  avis?: { libelle: string; ton: TonAvis };
}

export interface RepereChiffre {
  colonnes: readonly string[];
  lignes: readonly LigneRepere[];
}

export interface RepereSecondaire {
  titre: string;
  tableau: RepereChiffre;
  note: string;
}

export interface SectionEtudes {
  id: string;
  ancre: string;
  titre: string;
  niveau: NiveauPreuve;
  verdict: string;
  paragraphes: readonly string[];
  limites: readonly string[];
  reperes: RepereChiffre;
  reperesSecondaires?: RepereSecondaire;
  pourToi: string;
  conseils?: readonly string[];
  sources: readonly SourceEtude[];
}
