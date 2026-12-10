// Repères, volet « Séances à proposer » (`seances_externes`, lecture seule) : liste compacte, la plus récente d'abord,
// recherche dès que la liste peut dépasser deux écrans, une séance ouverte en place (au bureau : liste à gauche, fiche
// à droite), « Copier la séance » et « Télécharger en PDF ». Pensé pour 0, 1, une dizaine et des centaines de séances.
const UIP = { ouverte: null, recherche: "", vus: 0, statut: null, pdf: null, downloads: undefined, sondee: false };
const SEANCES_PAR_PAGE = 20;
const SEUIL_RECHERCHE = 12;

function sonderTelechargement() {
  if (UIP.sondee) return;
  UIP.sondee = true;
  Promise.resolve().then(() => (window.claude && window.claude.use ? window.claude.use("downloads") : null))
    .then(d => { UIP.downloads = d || null; }, () => { UIP.downloads = null; })
    .then(() => { if (ROUTE.vue === "reperes" && ROUTE.ancre === "seances") rendreReperes(); });
}

async function copierSeance(s) {
  try {
    await navigator.clipboard.writeText(texteSeance(s));
    UIP.statut = { ok: true, texte: "Séance copiée." };
  } catch {
    UIP.statut = { texte: "Copie refusée par le navigateur. Réessaie d'un toucher sur le bouton." };
  }
  rendreReperes();
  $("seances-copier")?.focus({ preventScroll: true });
}

function actionsFiche(s) {
  const boite = el("div", "fiche__actions");
  const copier = bouton("seances-copier", "btn btn--inverse", "Copier la séance");
  copier.addEventListener("click", () => copierSeance(s));
  boite.append(copier);
  if (UIP.downloads) {
    const enCours = !!UIP.pdf, pdf = bouton("seances-pdf", "btn btn--contour" + (enCours ? " btn--travail" : ""), enCours ? "Fabrication du PDF…" : "Télécharger en PDF");
    pdf.setAttribute("aria-disabled", String(enCours));
    pdf.setAttribute("aria-busy", String(enCours));
    pdf.addEventListener("click", () => telechargerPdf(s));
    boite.append(pdf);
  }
  const statut = el("p", "statut fiche__statut" + (UIP.statut && UIP.statut.ok ? " statut--ok" : ""), UIP.statut ? UIP.statut.texte : "");
  statut.id = "seances-statut";
  statut.setAttribute("role", "status");
  boite.append(statut);
  return boite;
}

function ligneProposee(s, ouverte) {
  const c = comptes(s), b = bouton("seance-ext-" + slug(s.id || s.titre), "proposee");
  b.setAttribute("aria-expanded", String(ouverte));
  b.setAttribute("aria-controls", "fiche-" + slug(s.id || s.titre));
  const texte = el("span", "proposee__texte");
  texte.append(el("span", "proposee__titre", s.titre));
  const sous = [s.pour, s.duree].filter(Boolean).join(" · ");
  if (sous) texte.append(el("span", "proposee__pour", sous));
  const chiffres = [c.exercices && pluriel(c.exercices, "exercice", "exercices"), c.series && pluriel(c.series, "série", "séries")].filter(Boolean).join(" · ");
  b.append(texte, el("span", "proposee__comptes chiffre", chiffres || "–"));
  b.addEventListener("click", () => {
    UIP.ouverte = ouverte && !LARGE.matches ? null : s.id || s.titre;
    UIP.statut = null;
    rendreReperes();
    $(b.id)?.focus({ preventScroll: true });
  });
  return b;
}

function rechercheSeances(total, trouvees) {
  const boite = el("div", "seances-recherche");
  const champ = champSaisie({ id: "seances-recherche", libelle: "Chercher une séance (titre ou pour qui)", valeur: UIP.recherche, type: "search", indice: "dos, débutante, jambes…" });
  champ.querySelector("input").addEventListener("input", e => { UIP.recherche = e.target.value; UIP.vus = 0; rendreReperes(); });
  boite.append(champ, el("p", "note-bas chiffre", UIP.recherche.trim() ? `${pluriel(trouvees, "séance trouvée", "séances trouvées")} sur ${nombre(total)}` : `${pluriel(total, "séance", "séances")}, la plus récente d'abord`));
  return boite;
}

function videSeances() {
  const v = el("div", "vide surface seances-vide");
  v.append(el("h2", "seances-vide__titre", "Aucune séance proposée pour l'instant"),
    el("p", "", "Les séances que tu prépares pour d'autres se rangent ici, prêtes à copier ou à télécharger en PDF."),
    el("p", "", "Pour en ajouter une, demande-la à Claude dans la conversation : il l'écrit dans le carnet et elle apparaît ici."));
  return v;
}

function listeProposees(liste, ouverte, large) {
  const vus = liste.slice(0, UIP.vus || SEANCES_PAR_PAGE), ol = el("ol", "proposees");
  ol.setAttribute("aria-label", "Séances à proposer, la plus récente d'abord");
  for (const s of vus) {
    const li = el("li", "proposees__item"), estOuverte = ouverte && ouverte === s;
    li.append(ligneProposee(s, estOuverte));
    if (estOuverte && !large) li.append(ficheSeance(s, { actions: actionsFiche(s), enPlace: true }));
    ol.append(li);
  }
  const noeuds = [ol];
  if (liste.length > vus.length) {
    const plus = bouton("seances-plus", "btn btn--contour", `Afficher ${nombre(Math.min(SEANCES_PAR_PAGE, liste.length - vus.length))} séances de plus`);
    plus.addEventListener("click", () => { UIP.vus = vus.length + SEANCES_PAR_PAGE; rendreReperes(); });
    noeuds.push(plus);
  }
  if (!liste.length) noeuds.push(el("p", "vide vide--compact", "Aucune séance ne correspond à cette recherche."));
  return noeuds;
}

function voletSeances() {
  sonderTelechargement();
  const toutes = seancesTriees(D.seances_externes);
  if (!toutes.length) return videSeances();
  const liste = filtrerSeances(toutes, UIP.recherche), large = LARGE.matches;
  let ouverte = liste.find(s => (s.id || s.titre) === UIP.ouverte) || null;
  if (!ouverte && large) ouverte = liste[0] || null;
  const colonne = el("div", "seances-liste");
  if (toutes.length > SEUIL_RECHERCHE) colonne.append(rechercheSeances(toutes.length, liste.length));
  else colonne.append(el("p", "note-bas chiffre", `${pluriel(toutes.length, "séance", "séances")}, la plus récente d'abord`));
  colonne.append(...listeProposees(liste, ouverte, large));
  const corps = el("div", "seances" + (UI.entree ? " cascade" : ""));
  corps.append(colonne);
  if (large && ouverte) { const fiche = el("div", "seances-fiche"); fiche.append(ficheSeance(ouverte, { actions: actionsFiche(ouverte) })); corps.append(fiche); }
  return corps;
}
