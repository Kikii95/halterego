// Vue Suivi : trois étages. La semaine et la pesée ; la progression, huit semaines et la nutrition ; l'historique des
// séances replié, par mois, une ligne compacte par séance (pensé pour 0, 1, une saison et des centaines).
const MOIS_SEANCES_PAR_PAGE = 6;

function detailSeance(x, cat) {
  const d = el("div", "seance-detail-hist");
  d.id = "suivi-detail-" + x.id;
  const lignes = Object.entries(x.log.sets || {}).map(([ex, a]) => [cat[ex] ? cat[ex].n : ex, resumeSeries(cat[ex] || { n: ex }, a)]).filter(([, t]) => t);
  d.append(lignes.length ? lecture(lignes) : el("p", "note-bas", "Aucune série validée dans cette séance."));
  if (x.log.notes) d.append(el("p", "seance-detail-hist__notes", x.log.notes));
  const ouvrir = bouton("suivi-ouvrir-" + x.id, "btn btn--contour", "Ouvrir dans Séance");
  ouvrir.addEventListener("click", () => { choisirJour(x.date); UI.prog = x.session; location.hash = "#seance"; });
  const suppr = bouton("suivi-supprimer-" + x.id, "btn btn--alerte", "Supprimer");
  suppr.addEventListener("click", () => {
    const annuler = supprimerSeance(x.id);
    UIS.seanceOuverte = null;
    rendreSuivi();
    if (annuler) annoncer("Séance supprimée.", async () => { await annuler(); rendreSuivi(); }, DUREE_ANNULER_MS, "Séance rétablie.");
  });
  const actions = el("div", "formulaire__actions");
  actions.append(ouvrir, suppr);
  d.append(actions);
  return d;
}

function ligneSeance(x, cat) {
  const ouverte = UIS.seanceOuverte === x.id, liste = actifs().liste;
  const b = bouton("suivi-seance-" + x.id, "seance-ligne" + (x.log.done ? "" : " seance-ligne--ouverte-encore"));
  b.setAttribute("aria-expanded", String(ouverte));
  b.setAttribute("aria-controls", "suivi-detail-" + x.id);
  const rail = el("span", "seance-ligne__rail");
  rail.append(trace(x.part));
  const infos = `${pluriel(x.series, "série", "séries")}${x.minutes ? " · " + x.minutes + " min" : ""}${x.log.done ? "" : " · pas terminée"}`;
  b.append(el("span", "seance-ligne__date chiffre", dateCourte(x.date).replace(".", "")), el("span", "seance-ligne__nom", nomCourt(nomProgramme(x.session, liste))),
    rail, el("span", "seance-ligne__infos chiffre", infos));
  b.addEventListener("click", () => { UIS.seanceOuverte = ouverte ? null : x.id; rendreSuivi(); });
  return ouverte ? [b, detailSeance(x, cat)] : [b];
}

function contenuHistoriqueSeances(mois, cat) {
  const vus = mois.slice(0, UIS.moisVus || MOIS_SEANCES_PAR_PAGE);
  const noeuds = vus.map(m => {
    const bloc = el("div", "mois");
    const tete = el("div", "mois__tete");
    const series = m.seances.reduce((t, x) => t + x.series, 0);
    tete.append(etiquette(moisLong(m.mois)), el("span", "mois__resume chiffre", `${pluriel(m.seances.length, "séance", "séances")} · ${nombre(series)} séries`));
    bloc.append(tete, ...m.seances.flatMap(x => ligneSeance(x, cat)));
    return bloc;
  });
  if (mois.length > vus.length) {
    const plus = bouton("suivi-mois-plus", "btn btn--contour", `Afficher ${nombre(Math.min(MOIS_SEANCES_PAR_PAGE, mois.length - vus.length))} mois de plus`);
    plus.addEventListener("click", () => { UIS.moisVus = vus.length + MOIS_SEANCES_PAR_PAGE; rendreSuivi(); });
    noeuds.push(plus);
  }
  noeuds.push(el("p", "note-bas", "Trait : tonnage de la séance face à la plus lourde de l'historique."));
  return noeuds;
}

function blocHistorique(cat) {
  const mois = moisDeSeances(D.logs, cat), n = mois.reduce((t, m) => t + m.seances.length, 0);
  if (!n) {
    const s = el("section", "replie surface replie--vide");
    const ouvrir = el("a", "btn btn--contour", "Ouvrir la séance du jour");
    ouvrir.href = "#seance";
    ouvrir.id = "suivi-vers-seance";
    s.append(enteteSection("Historique des séances", null, "aucune"), el("p", "note-bas", "Chaque séance validée se range ici, mois par mois."), ouvrir);
    return s;
  }
  const depuis = mois[mois.length - 1].mois;
  return replie("suivi-historique", "Historique des séances", `${pluriel(n, "séance", "séances")} depuis ${moisLong(depuis).toLowerCase()}`, () => contenuHistoriqueSeances(mois, cat), rendreSuivi);
}

LARGE.addEventListener("change", () => { if (ROUTE.vue === "suivi") rendreSuivi(); });

function rendreSuivi() {
  if (enAttente("logs") || enAttente("weights")) { rendreSquelette("suivi", "Suivi"); return; }
  garderFocus(() => {
    const cat = catalogue(actifs().liste), b = bilanSemaine(aujourdHui(), D.logs, D.plan, cat), hote = $("vue-suivi");
    hote.setAttribute("aria-busy", "false");
    const tete = el("header", "entete-ecran");
    const h1 = el("h1", "titre-ecran", "Suivi");
    h1.id = "suivi-titre";
    tete.append(h1, el("p", "entete-ecran__sous", `Semaine du ${dateCourte(b.jours[0].jour)} au ${dateCourte(b.jours[b.jours.length - 1].jour)}`));
    const grille = el("div", "suivi-grille" + (UI.entree ? " cascade" : ""));
    const [semaine, pesee, muscles, progression, semaines, nutrition, historique] = [blocSemaine(b), blocPesee(), blocMuscles(b), blocProgression(cat), blocSemaines(), blocNutritionSemaine(), blocHistorique(cat)];
    if (LARGE.matches) {
      const gauche = el("div", "colonne colonne--suivi"), droite = el("div", "colonne colonne--suivi");
      gauche.append(...cascade([semaine, muscles, semaines]));
      droite.append(...cascade([pesee, progression, nutrition]));
      grille.append(gauche, droite, historique);
    } else grille.append(...cascade([semaine, pesee, muscles, progression, semaines, nutrition, historique]));
    vider(hote, tete, grille);
  });
}
