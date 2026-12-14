import { NOTE_FIN_ETUDES } from "@/content/etudes";

// La note du carnet finit sur une phrase qui décrit ses « Pour toi » (des conseils de coach). Ici ils sont autre chose :
// les calculs de l'appli appliqués au compte. La phrase est remplacée, le reste de la note est gardé tel quel.

const PHRASE_POUR_TOI = /Les « Pour toi »[^.]*\./;

export const PHRASE_POUR_TOI_APPLI =
  "Les « Pour toi » ne sont pas des conclusions d'études : ce sont les calculs de l'appli appliqués à ton profil.";

export function noteFin(): string {
  const reste = NOTE_FIN_ETUDES.replace(PHRASE_POUR_TOI, "").trim();
  return `${reste} ${PHRASE_POUR_TOI_APPLI}`;
}
