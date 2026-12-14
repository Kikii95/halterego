export type NiveauPreuve = "solide" | "moyen" | "faible";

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
  avis: { libelle: string; ton: TonAvis };
}

export interface RepereChiffre {
  colonnes: readonly string[];
  lignes: readonly LigneRepere[];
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
  pourToi: string;
  sources: readonly SourceEtude[];
}
