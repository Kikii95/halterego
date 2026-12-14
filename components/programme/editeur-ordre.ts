import { EDITEUR_PROGRAMME, PROGRAMME_PERSO } from "@/core/constants";

// Gestes purs de l'éditeur : ordre des listes (boutons monter / descendre, sans glisser-déposer), retrait et rétablissement
// d'un élément, identifiants `perso-<slug>`.

// Déplace l'élément d'un rang vers le haut (-1) ou le bas (1) ; au bord de la liste, la liste est rendue telle quelle.
export function deplacer<T>(liste: readonly T[], index: number, sens: -1 | 1): T[] {
  const cible = index + sens;
  if (index < 0 || index >= liste.length || cible < 0 || cible >= liste.length) return [...liste];
  const copie = [...liste];
  const [element] = copie.splice(index, 1);
  // L'index est borné plus haut : splice rend bien un élément, même si T admet undefined.
  copie.splice(cible, 0, element as T);
  return copie;
}

export function retirer<T>(liste: readonly T[], index: number): T[] {
  return liste.filter((_, i) => i !== index);
}

// Remet un élément retiré à son rang (annulation) ; un rang trop grand le met en fin de liste.
export function inserer<T>(liste: readonly T[], index: number, element: T): T[] {
  const copie = [...liste];
  copie.splice(Math.min(Math.max(index, 0), copie.length), 0, element);
  return copie;
}

export function remplacer<T>(liste: readonly T[], index: number, element: T): T[] {
  return liste.map((courant, i) => (i === index ? element : courant));
}

// « Dos & Épaules » → « dos-epaules » : sans accent, minuscules, tirets ; jamais vide.
export function racine(nom: string): string {
  const net = nom
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return net === "" ? EDITEUR_PROGRAMME.SLUG_REPLI : net;
}

// Rend `base`, ou `base-2`, `base-3`… tant que l'identifiant est pris, sans dépasser la longueur permise.
export function identifiantLibre(base: string, pris: ReadonlySet<string>, longueurMax: number = PROGRAMME_PERSO.ID_MAX): string {
  const coupe = (texte: string, suffixe: string) => `${texte.slice(0, longueurMax - suffixe.length).replace(/-+$/, "")}${suffixe}`;
  let rang = 1;
  let candidat = coupe(base, "");
  while (pris.has(candidat)) {
    rang += 1;
    candidat = coupe(base, `-${rang}`);
  }
  return candidat;
}

// Identifiant d'un programme ou d'un exercice personnel : `perso-` + le nom en slug.
export function identifiantPerso(nom: string, pris: ReadonlySet<string>): string {
  const prefixe = PROGRAMME_PERSO.PREFIXE_PERSO;
  return identifiantLibre(`${prefixe}${racine(nom)}`, pris);
}

// Identifiant d'une journée : le nom en slug, unique dans le programme.
export function identifiantJournee(nom: string, pris: ReadonlySet<string>): string {
  return identifiantLibre(racine(nom), pris);
}

interface CitantProgramme {
  id: string;
  nom: string;
  jours: readonly { creneaux: readonly { exerciceId: string; variante?: { exerciceId: string } | null | undefined }[] }[];
}

// Les programmes dont un créneau (ou sa variante) cite l'exercice : le service refuse de l'effacer tant qu'il y en a.
export function programmesCitant<P extends CitantProgramme>(programmes: readonly P[], exerciceId: string): P[] {
  return programmes.filter((p) => p.jours.some((j) => j.creneaux.some((c) => c.exerciceId === exerciceId || c.variante?.exerciceId === exerciceId)));
}

// Un identifiant personnel (perso-… ou carnet-…) : ce que l'éditeur peut modifier ou effacer ; les autres viennent du code.
export function estPersonnel(id: string): boolean {
  return id.startsWith(PROGRAMME_PERSO.PREFIXE_PERSO) || id.startsWith(PROGRAMME_PERSO.PREFIXE_CARNET);
}
