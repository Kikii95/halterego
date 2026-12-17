import type { SourceEtude } from "@/content/etudes";

// La référence d'une source en une ligne : auteurs (année). titre. Un point déjà posé après « et al. » n'est pas doublé ;
// sans auteurs, l'année ouvre la ligne : « 2025. Titre ».
export function libelleSource(s: SourceEtude): string {
  const auteurs = s.auteurs.trim();
  if (auteurs === "") return s.annee == null ? s.titre : `${s.annee}. ${s.titre}`;
  const tete = s.annee == null ? auteurs : `${auteurs} (${s.annee})`;
  return `${tete}${tete.endsWith(".") ? "" : "."} ${s.titre}`;
}
