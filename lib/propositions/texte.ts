import { type ExerciceFiche, type Fiche, lienGeste } from "./fiche";

// Texte brut « à copier » d'une fiche : port de calculs-seances.js:68-92 (conseil principal avant les exercices, liens en clair).
// Le champ `pour` n'y figure jamais (ADR-0005 § 7, point de vigilance ADR-0002).

const LOCALE = "fr";
const SEPARATEUR_ENTETE = " · ";
const PUCE = "• ";
const TITRE_REGLES = "RÈGLES DE CETTE SÉANCE";
const TITRE_QUESTIONS = "QUESTIONS";
const TITRE_EVITER = "À ÉVITER";

export const CONSEIL_PRINCIPAL = {
  titre: "La fourchette choisit ta charge",
  texte:
    "Chaque exercice donne une fourchette de répétitions, par exemple 8 à 12. Choisis un poids qui te fait finir la série dans cette fourchette, en t'arrêtant quand il te reste 1 à 3 répétitions possibles. Tu n'as pas besoin d'aller jusqu'à l'échec : t'en approcher suffit, et c'est ce qui compte le plus.",
  poidsTitre: "Trouver ton poids",
  poids: [
    "Tu n'atteins pas le bas de la fourchette → trop lourd, baisse.",
    "Tu atteins le bas, et il te reste 1 à 3 répétitions en réserve → c'est ton poids.",
    "Tu atteins le haut et tu pourrais encore en faire plus de 3 → trop léger, monte.",
  ],
  progresserTitre: "Progresser",
  progresser: "Quand toutes tes séries arrivent en haut de la fourchette, monte la charge la fois suivante.",
} as const;

const capitales = (t: string): string => t.toLocaleUpperCase(LOCALE);
const minusculeDebut = (t: string): string => t.charAt(0).toLocaleLowerCase(LOCALE) + t.slice(1);
const puces = (lignes: readonly string[]): string[] => lignes.map((l) => PUCE + l);

function texteExercice(x: ExerciceFiche): string {
  const tete = [(x.numero ? `${x.numero}. ` : "") + x.n, x.series, x.repos && `repos ${x.repos}`].filter(Boolean).join(SEPARATEUR_ENTETE);
  const lien = lienGeste(x.q);
  return [
    tete,
    x.travaille && `Travaille : ${minusculeDebut(x.travaille)}`,
    x.geste && `Geste : ${minusculeDebut(x.geste)}`,
    lien && `Voir le geste : ${lien}`,
  ]
    .filter(Boolean)
    .join("\n");
}

function texteConseil(): string {
  const c = CONSEIL_PRINCIPAL;
  return [capitales(c.titre), c.texte, `${c.poidsTitre} :`, ...puces(c.poids), `${c.progresserTitre} : ${minusculeDebut(c.progresser)}`].join("\n");
}

export function texteFiche(f: Fiche): string {
  const parties = [[f.titre, f.duree && `Durée : ${f.duree}`].filter(Boolean).join("\n")];
  if (f.chapeau) parties.push(f.chapeau);
  parties.push(texteConseil());
  if (f.regles.length) parties.push([TITRE_REGLES, ...puces(f.regles)].join("\n"));
  for (const b of f.blocs) parties.push([b.nom && capitales(b.nom), ...b.ex.map(texteExercice)].filter(Boolean).join("\n\n"));
  if (f.questions.length) parties.push([TITRE_QUESTIONS, ...f.questions.map((x) => [x.q, x.r].filter(Boolean).join("\n"))].join("\n\n"));
  if (f.eviter.length) parties.push([TITRE_EVITER, ...puces(f.eviter)].join("\n"));
  if (f.note) parties.push(`Note : ${f.note}`);
  return parties.join("\n\n") + "\n";
}
