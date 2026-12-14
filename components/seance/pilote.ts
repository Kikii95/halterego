import type { Carnet } from "./useCarnet";

// Ce que l'écran de séance demande à son pilote : celui de la séance en salle (file hors ligne) ou celui du rattrapage
// d'une séance passée (écriture directe). L'écran ne connaît que ces gestes.
export type PiloteSeance = Pick<Carnet, "etat" | "valider" | "supprimer" | "corriger" | "aller" | "basculerVariante" | "allongerRepos" | "finRepos">;
