// Séances à proposer (`seances_externes`) : lecture tolérante, tri, recherche, numérotation, comptes et texte à copier.
// Tout est facultatif sauf `titre` et `blocs` ; dans un exercice, seul `n` est sûr. Calculs purs, testés sans DOM.
import { sansAccents } from "./calculs-nutrition.js";

export const RECHERCHE_VIDEO = "https://www.youtube.com/results?search_query=";
export const CONSEIL_PRINCIPAL = {
  titre: "La fourchette choisit ta charge",
  texte: [["Chaque exercice donne une fourchette de répétitions, par exemple "], ["8 à 12", true], [". Choisis un poids qui te fait finir la série "],
    ["dans cette fourchette", true], [", en t'arrêtant quand il te reste "], ["1 à 3 répétitions possibles", true],
    [". Tu n'as pas besoin d'aller jusqu'à l'échec : t'en approcher suffit, et c'est ce qui compte le plus."]],
  poidsTitre: "Trouver ton poids",
  poids: [
    { ou: "sous", mot: "trop lourd", texte: [["Tu n'atteins pas le "], ["bas", true], [" de la fourchette → trop lourd, baisse."]] },
    { ou: "dans", mot: "ton poids", texte: [["Tu atteins le bas, et il te reste 1 à 3 répétitions en réserve → c'est ton poids."]] },
    { ou: "dessus", mot: "trop léger", texte: [["Tu atteins le "], ["haut", true], [" et tu pourrais encore en faire plus de 3 → trop léger, monte."]] },
  ],
  progresserTitre: "Progresser",
  progresser: "Quand toutes tes séries arrivent en haut de la fourchette, monte la charge la fois suivante.",
};

const texteOuNull = v => (typeof v === "string" && v.trim() ? v.trim() : null);
const textes = v => (Array.isArray(v) ? v.map(texteOuNull).filter(Boolean) : []);
const CHAMPS_EXERCICE = ["series", "repos", "travaille", "geste", "q"];

export const lienGeste = q => (texteOuNull(q) ? RECHERCHE_VIDEO + encodeURIComponent(q.trim()) : null);
export const estEchauffement = bloc => /^echauffement/.test(sansAccents(bloc && bloc.nom));

function exerciceLisible(e) {
  const n = e && texteOuNull(e.n);
  if (!n) return null;
  const x = { n };
  for (const c of CHAMPS_EXERCICE) { const v = texteOuNull(e[c]); if (v) x[c] = v; }
  return x;
}

/** Un document lu dans la base, réduit à ce qui s'affiche ; null si le titre ou les blocs manquent. */
export function seanceLisible(doc) {
  const titre = doc && texteOuNull(doc.titre);
  if (!titre || !Array.isArray(doc.blocs)) return null;
  let numero = 0;
  const blocs = doc.blocs.filter(b => b && typeof b === "object").map(b => {
    const echauffement = estEchauffement(b);
    const ex = (Array.isArray(b.ex) ? b.ex : []).map(exerciceLisible).filter(Boolean).map(x => (echauffement ? x : { ...x, numero: ++numero }));
    return { nom: texteOuNull(b.nom), echauffement, ex };
  }).filter(b => b.ex.length || b.nom);
  const questions = (Array.isArray(doc.questions) ? doc.questions : []).map(x => ({ q: x && texteOuNull(x.q), r: x && texteOuNull(x.r) })).filter(x => x.q || x.r);
  const s = { id: doc.id, titre, blocs, questions, regles: textes(doc.regles), eviter: textes(doc.eviter) };
  for (const c of ["pour", "duree", "chapeau", "note"]) { const v = texteOuNull(doc[c]); if (v) s[c] = v; }
  s.creeA = typeof doc.creeA === "number" && Number.isFinite(doc.creeA) ? new Date(doc.creeA).toISOString() : texteOuNull(doc.creeA) || "";
  return s;
}

/** Exercices (hors échauffement) et séries annoncées « N × … ». */
export function comptes(s) {
  const ex = s.blocs.flatMap(b => (b.echauffement ? [] : b.ex));
  const series = ex.reduce((t, x) => { const m = /^(\d+)\s*[×x]/.exec(x.series || ""); return t + (m ? Number(m[1]) : 0); }, 0);
  return { exercices: ex.length, series };
}

/** La plus récente d'abord (date de création), puis par titre. */
export function seancesTriees(docs) {
  return (docs || []).map(seanceLisible).filter(Boolean)
    .sort((a, b) => (a.creeA === b.creeA ? a.titre.localeCompare(b.titre, "fr") : a.creeA < b.creeA ? 1 : -1));
}

export function filtrerSeances(liste, recherche) {
  const r = sansAccents(recherche).trim();
  return r ? liste.filter(s => sansAccents(`${s.titre} ${s.pour || ""}`).includes(r)) : liste;
}

export const liensGestes = s => s.blocs.flatMap(b => b.ex).map(x => lienGeste(x.q)).filter(Boolean);
const brut = segments => segments.map(([t]) => t).join("");
const capitales = t => t.toLocaleUpperCase("fr");
const minusculeDebut = t => t.charAt(0).toLocaleLowerCase("fr") + t.slice(1);

function texteExercice(x) {
  const tete = [(x.numero ? `${x.numero}. ` : "") + x.n, x.series, x.repos && `repos ${x.repos}`].filter(Boolean).join(" · ");
  return [tete, x.travaille && `Travaille : ${minusculeDebut(x.travaille)}`, x.geste && `Geste : ${minusculeDebut(x.geste)}`, x.q && `Voir le geste : ${lienGeste(x.q)}`].filter(Boolean).join("\n");
}

/** Texte brut à envoyer dans une messagerie : la fiche dans l'ordre, le conseil principal avant les exercices, liens en clair. */
export function texteSeance(s) {
  const C = CONSEIL_PRINCIPAL, parties = [[s.titre, s.duree && `Durée : ${s.duree}`].filter(Boolean).join("\n")];
  if (s.chapeau) parties.push(s.chapeau);
  parties.push([capitales(C.titre), brut(C.texte), `${C.poidsTitre} :`, ...C.poids.map(p => `• ${brut(p.texte)}`), `${C.progresserTitre} : ${minusculeDebut(C.progresser)}`].join("\n"));
  if (s.regles.length) parties.push(["RÈGLES DE CETTE SÉANCE", ...s.regles.map(r => `• ${r}`)].join("\n"));
  for (const b of s.blocs) parties.push([b.nom && capitales(b.nom), ...b.ex.map(texteExercice)].filter(Boolean).join("\n\n"));
  if (s.questions.length) parties.push(["QUESTIONS", ...s.questions.map(x => [x.q, x.r].filter(Boolean).join("\n"))].join("\n\n"));
  if (s.eviter.length) parties.push(["À ÉVITER", ...s.eviter.map(r => `• ${r}`)].join("\n"));
  if (s.note) parties.push(`Note : ${s.note}`);
  return parties.join("\n\n") + "\n";
}
