import type { SourceEtude } from "@/content/etudes";

// La référence d'une source en une ligne : auteurs (année). titre. Un point déjà posé après « et al. » n'est pas doublé.
export function libelleSource(s: SourceEtude): string {
  const annee = s.annee == null ? "" : ` (${s.annee})`;
  const tete = `${s.auteurs}${annee}`;
  return `${tete}${tete.endsWith(".") ? "" : "."} ${s.titre}`;
}
