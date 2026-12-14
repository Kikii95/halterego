import { PROPOSITIONS } from "@/core/constants";

// Le lien « voir le geste » : l'adresse notée sur le créneau si c'en est une (http ou https seulement), sinon une
// recherche vidéo sur ce texte, sinon sur le nom de l'exercice.

function adresseWeb(texte: string): string | null {
  try {
    const url = new URL(texte);
    return url.protocol === "https:" || url.protocol === "http:" ? url.href : null;
  } catch {
    return null;
  }
}

export function lienGeste(geste: string | null, nomExercice: string): string {
  const note = geste?.trim() ?? "";
  return (note ? adresseWeb(note) : null) ?? `${PROPOSITIONS.RECHERCHE_VIDEO}${encodeURIComponent(note || nomExercice)}`;
}
