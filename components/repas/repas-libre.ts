import { lireDecimal } from "@/components/shared/lire-decimal";
import { REPAS_LIBRE } from "@/core/constants";
import type { LigneJournal, Repas } from "@/lib/foods";
import { modifierRepasLibreSchema } from "@/lib/validation/journal";

// Le repas libre à l'écran : ce qu'on tape (du texte, virgule acceptée), ce qu'on envoie, et comment une ligne libre se lit.
// Une ligne libre vaut 100 g d'elle-même (ADR-0005 § 4) : sa quantité n'est jamais montrée, ses glucides et lipides sont facultatifs (vides = inconnus).

export interface BrouillonLibre {
  nom: string;
  kcal: string;
  proteines: string;
  glucides: string;
  lipides: string;
  repas: Repas;
}

export interface RepasLibreEnvoye {
  nom: string;
  kcal: number;
  proteines: number;
  glucides: number | null;
  lipides: number | null;
  repas: Repas;
}

export type Verification = { ok: true; saisie: RepasLibreEnvoye } | { ok: false; erreur: string };

export const estLibre = (ligne: Pick<LigneJournal, "source">): boolean => ligne.source === REPAS_LIBRE.SOURCE;

const MANQUE = {
  kcal: "Indique les kcal du repas",
  proteines: "Indique les protéines du repas (0 s'il n'y en a pas)",
  glucides: "Glucides illisibles : un nombre, ou laisse vide",
  lipides: "Lipides illisibles : un nombre, ou laisse vide",
} as const;

export function verifierRepasLibre(b: BrouillonLibre): Verification {
  const kcal = lireDecimal(b.kcal);
  const proteines = lireDecimal(b.proteines);
  if (kcal == null) return { ok: false, erreur: MANQUE.kcal };
  if (proteines == null) return { ok: false, erreur: MANQUE.proteines };
  const glucides = lireDecimal(b.glucides);
  const lipides = lireDecimal(b.lipides);
  if (b.glucides.trim() !== "" && glucides == null) return { ok: false, erreur: MANQUE.glucides };
  if (b.lipides.trim() !== "" && lipides == null) return { ok: false, erreur: MANQUE.lipides };
  const lu = modifierRepasLibreSchema.omit({ id: true }).safeParse({ repas: b.repas, nom: b.nom, kcal, proteines, glucides, lipides });
  if (!lu.success) return { ok: false, erreur: lu.error.issues[0]?.message ?? "Repas invalide" };
  return { ok: true, saisie: lu.data };
}

export function brouillonDepuisLigne(ligne: LigneJournal): BrouillonLibre {
  const p = ligne.pour100;
  const macro = (g: number, inconnu: boolean | undefined) => (inconnu ? "" : String(Math.round(g)));
  return {
    nom: ligne.nom,
    kcal: String(Math.round(p.kcal)),
    proteines: String(Math.round(p.proteines)),
    glucides: macro(p.glucides, ligne.inconnus?.glucides),
    lipides: macro(p.lipides, ligne.inconnus?.lipides),
    repas: ligne.repas,
  };
}

export const BROUILLON_VIDE = (repas: Repas): BrouillonLibre => ({ nom: "", kcal: "", proteines: "", glucides: "", lipides: "", repas });

// Glucides et lipides d'un total : un minimum dès qu'une ligne libre ne les donne pas.
export const lectureMacro = (grammes: number, minimum: boolean): string => (minimum ? `≥ ${grammes}` : String(grammes));

export const MENTION_MACROS_PARTIELLES = "Glucides et lipides : au moins ces valeurs, un repas libre ne les donne pas.";
