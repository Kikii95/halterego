// Fiche d'une séance à proposer, lecture seule : titre, pour qui et durée, chapeau, conseil principal (bloc fixe, le plus
// visible), règles propres, blocs et exercices, questions, à éviter, note. Le même rendu sert à l'écran et au gabarit du PDF.
const POSITIONS_FOURCHETTE = { sous: 0.12, dans: 0.36, dessus: 0.9 };

function riche(segments, cls) {
  const p = el("p", cls);
  for (const [texte, fort] of segments) p.append(fort ? el("strong", "", texte) : document.createTextNode(texte));
  return p;
}

function fourchette(ou) {
  const f = el("span", "fourchette fourchette--" + ou);
  f.setAttribute("aria-hidden", "true");
  f.style.setProperty("--pos", String(POSITIONS_FOURCHETTE[ou]));
  f.append(el("span", "fourchette__zone"), el("span", "fourchette__curseur"));
  return f;
}

function blocConseil(o) {
  const C = CONSEIL_PRINCIPAL, s = el("section", "conseil surface surface--active");
  if (!o.export) s.dataset.lueur = "";
  const h = el("h3", "conseil__titre", C.titre);
  const poids = el("ol", "conseil__poids");
  for (const p of C.poids) {
    const li = el("li", "conseil__ligne conseil__ligne--" + p.ou);
    li.append(fourchette(p.ou), riche(p.texte, "conseil__ligne-texte"));
    poids.append(li);
  }
  const progresser = el("p", "conseil__progresser");
  progresser.append(etiquette(C.progresserTitre), el("span", "", C.progresser));
  s.append(etiquette("Le conseil principal", "conseil__etiquette"), h, riche(C.texte, "conseil__texte"), el("h4", "conseil__sous-titre", C.poidsTitre), poids, progresser);
  return s;
}

function lienVoirGeste(x) {
  const a = el("a", "lien-bouton exo__lien", "Voir le geste");
  a.href = lienGeste(x.q);
  a.target = "_blank";
  a.rel = "noopener";
  a.setAttribute("aria-label", `Voir le geste : ${x.n} (vidéos, nouvel onglet)`);
  a.dataset.lienPdf = "";
  a.append(picto("externe"));
  return a;
}

function exerciceFiche(x) {
  const li = el("li", "exo" + (x.numero ? "" : " exo--libre"));
  li.dataset.coupe = "";
  const tete = el("div", "exo__tete");
  if (x.numero) tete.append(el("span", "exo__numero chiffre", String(x.numero).padStart(2, "0")));
  tete.append(el("h4", "exo__nom", x.n));
  li.append(tete);
  const mesures = [x.series, x.repos && `repos ${x.repos}`].filter(Boolean);
  if (mesures.length) li.append(el("p", "exo__mesures chiffre", mesures.join(" · ")));
  if (x.travaille) { const p = el("p", "exo__travaille"); p.append(etiquette("Travaille"), el("span", "", x.travaille)); li.append(p); }
  if (x.geste) { const p = el("p", "exo__geste"); p.append(etiquette("Geste"), el("span", "", x.geste)); li.append(p); }
  if (x.q) li.append(lienVoirGeste(x));
  return li;
}

function blocFiche(b) {
  const s = el("section", "fiche-bloc" + (b.echauffement ? " fiche-bloc--echauffement" : ""));
  s.dataset.coupe = "";
  if (b.nom) s.append(el("h3", "fiche-bloc__titre", b.nom));
  if (b.ex.length) { const ol = el("ol", "fiche-bloc__exos"); ol.append(...b.ex.map(exerciceFiche)); s.append(ol); }
  return s;
}

function listeFiche(titre, items, cls) {
  const s = el("section", "fiche-liste " + cls);
  s.dataset.coupe = "";
  const ul = el("ul");
  for (const t of items) { const li = el("li"); const signe = el("i", "signe signe--croix"); signe.setAttribute("aria-hidden", "true"); li.append(signe, el("span", "", t)); ul.append(li); }
  s.append(el("h3", "fiche-bloc__titre", titre), ul);
  return s;
}

function questionsFiche(questions) {
  const s = el("section", "fiche-questions");
  s.dataset.coupe = "";
  const grille = el("div", "fiche-questions__grille");
  for (const x of questions) {
    const carte = el("div", "question");
    if (x.q) carte.append(el("h4", "question__q", x.q));
    if (x.r) carte.append(el("p", "question__r", x.r));
    grille.append(carte);
  }
  s.append(el("h3", "fiche-bloc__titre", "Questions"), grille);
  return s;
}

/** La fiche complète. `o.export` : gabarit du PDF (sans identifiant, sans « pour qui », sans bouton ni lueur au pointeur) ;
    `o.enPlace` : ouverte sous sa ligne au téléphone, qui montre déjà le titre et le « pour qui ». */
function ficheSeance(s, o = {}) {
  const f = el("article", "fiche" + (o.export ? " fiche--export" : ""));
  const tete = el("header", "fiche__tete");
  const h = el("h2", "fiche__titre" + (o.enPlace ? " sr-only" : ""), s.titre);
  if (!o.export) { h.id = "seance-ext-titre"; f.setAttribute("aria-labelledby", h.id); f.id = "fiche-" + slug(s.id || s.titre); }
  const meta = [!o.export && s.pour, s.duree].filter(Boolean);
  tete.append(h);
  if (meta.length && !o.enPlace) tete.append(el("p", "fiche__meta chiffre", meta.join(" · ")));
  if (o.actions) tete.append(o.actions);
  f.append(tete);
  if (s.chapeau) f.append(el("p", "fiche__chapeau", s.chapeau));
  f.append(blocConseil(o));
  if (s.regles.length) {
    const r = el("section", "fiche-regles");
    const ul = el("ul");
    ul.append(...s.regles.map(t => el("li", "", t)));
    r.append(el("h3", "fiche-bloc__titre", "Règles de cette séance"), ul);
    f.append(r);
  }
  f.append(...s.blocs.map(blocFiche));
  if (s.questions.length) f.append(questionsFiche(s.questions));
  if (s.eviter.length) f.append(listeFiche("À éviter", s.eviter, "fiche-eviter"));
  if (s.note) { const n = el("aside", "fiche-note"); n.dataset.coupe = ""; n.append(etiquette("Note"), el("p", "", s.note)); f.append(n); }
  return f;
}
