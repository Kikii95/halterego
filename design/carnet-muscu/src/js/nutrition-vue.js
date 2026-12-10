// Vue Nutrition : en-tête (jour affiché, réglet de la part mangée), trois étages : le jour (reste, repas, ajout, stock),
// les sept derniers jours, l'historique replié par mois. Au téléphone une colonne dans l'ordre d'usage (le clavier suit
// l'écran), au bureau deux : le jour à droite, l'ajout, le stock et l'historique à gauche (DA § 9, Repas).
const MOIS_PAR_PAGE = 3;

function changerJour(jour) {
  UIN.jour = jour === aujourdHui() ? null : jour;
  UIN.edition = null;
  UIN.statut = null;
  rendreNutrition();
}

function teteNutrition(v) {
  const tete = el("header", "entete-ecran nutrition-tete");
  const ligne = el("div", "nutrition-tete__ligne");
  const h1 = el("h1", "titre-ecran", "Nutrition");
  h1.id = "nutrition-titre";
  const nav = el("div", "jour-nav");
  nav.setAttribute("role", "group");
  nav.setAttribute("aria-label", "Jour affiché");
  const avant = actionPicto("nutrition-jour-avant", "precedent", "Jour précédent", () => changerJour(decaler(v.jour, -1)));
  const apres = actionPicto("nutrition-jour-apres", "suivant", "Jour suivant", () => changerJour(decaler(v.jour, 1)));
  const libelle = el("p", "jour-nav__date", majuscule(dateLongue(v.jour)) + (v.jour === v.aujourdHui ? " · aujourd'hui" : ""));
  libelle.id = "nutrition-date";
  libelle.setAttribute("aria-live", "polite");
  nav.append(avant, libelle, apres);
  if (v.jour !== v.aujourdHui) {
    const retour = bouton("nutrition-aujourdhui", "lien-bouton", "Revenir à aujourd'hui");
    retour.addEventListener("click", () => changerJour(v.aujourdHui));
    nav.append(retour);
  }
  ligne.append(h1, nav);
  const part = v.objectif.kcal ? v.mange.kcal / v.objectif.kcal : 0;
  tete.append(ligne, reglet(part, `${nombre(Math.round(v.mange.kcal))} / ${nombre(v.objectif.kcal)} kcal`, "nutrition-lecture"));
  return tete;
}

function ligneJour(j, v) {
  const b = bouton("nutrition-jour-" + j.jour, "jour-ligne" + (j.jour === v.jour ? " jour-ligne--affiche" : ""));
  const atteint = j.n && j.kcal >= j.objectif;
  b.setAttribute("aria-label", `${majuscule(dateLongue(j.jour))} : ${j.n ? `${nombre(Math.round(j.kcal))} kcal sur ${nombre(j.objectif)}, ${nombre(Math.round(j.prot))} g de protéines` : "rien de noté"}. Afficher ce jour`);
  if (j.jour === v.jour) b.setAttribute("aria-current", "date");
  const rail = el("span", "jour-ligne__rail");
  rail.append(trace(j.objectif ? j.kcal / j.objectif : 0, atteint ? "trace--atteinte" : ""));
  b.append(el("span", "jour-ligne__date chiffre", dateCourte(j.jour).replace(".", "")), rail,
    el("span", "jour-ligne__valeur chiffre", j.n ? `${nombre(Math.round(j.kcal))} · ${nombre(Math.round(j.prot))} g` : "–"));
  b.addEventListener("click", () => { changerJour(j.jour); $("nutrition-titre")?.scrollIntoView({ block: "start" }); });
  return b;
}

function sectionSeptJours(v) {
  const s = el("section", "sept surface");
  s.setAttribute("aria-labelledby", "nutrition-sept-titre");
  const m = moyennes(v.sept);
  s.append(enteteSection("Les 7 derniers jours", "nutrition-sept-titre", `${m.suivis} / ${m.sur} jours notés`));
  s.append(lecture([["Moyenne par jour noté", m.kcal == null ? "–" : `${nombre(Math.round(m.kcal))} kcal`], ["Protéines par jour noté", m.prot == null ? "–" : `${nombre(Math.round(m.prot))} g`]]));
  if (!m.suivis) { s.append(el("p", "vide vide--compact", "Aucune journée notée sur les sept derniers jours. Chaque repas ajouté remplit la ligne de son jour ici.")); return s; }
  const liste = el("div", "jours-liste");
  liste.append(...cascade([...v.sept].reverse().map(j => ligneJour(j, v))));
  s.append(liste, el("p", "note-bas", "Le trait mesure les kcal du jour contre son objectif (bonus de séance compris) ; il s'allume quand l'objectif est atteint."));
  return s;
}

function contenuHistorique(mois) {
  const vus = mois.slice(0, UIN.moisVus || MOIS_PAR_PAGE), v = { jour: jourNutrition() };
  const noeuds = vus.map(m => {
    const bloc = el("div", "mois");
    const total = m.jours.reduce((t, j) => t + j.kcal, 0);
    bloc.append(el("div", "mois__tete"));
    bloc.firstChild.append(etiquette(moisLong(m.mois)), el("span", "mois__resume chiffre", `${pluriel(m.jours.length, "jour", "jours")} · moy. ${nombre(Math.round(total / m.jours.length))} kcal`));
    bloc.append(...m.jours.map(j => ligneJour({ ...j, objectif: objectifDuJour(D.S, j.jour, contexteNutrition()).kcal }, v)));
    return bloc;
  });
  if (mois.length > vus.length) {
    const plus = bouton("nutrition-mois-plus", "btn btn--contour", `Afficher ${pluriel(Math.min(MOIS_PAR_PAGE, mois.length - vus.length), "mois de plus", "mois de plus")}`);
    plus.addEventListener("click", () => { UIN.moisVus = vus.length + MOIS_PAR_PAGE; rendreNutrition(); });
    noeuds.push(plus);
  }
  return noeuds;
}

function sectionHistorique(v) {
  const mois = moisDeRepas(D.meals, v.sept[0].jour);
  const jours = mois.reduce((t, m) => t + m.jours.length, 0);
  if (!jours) {
    const s = el("section", "replie surface replie--vide");
    s.append(enteteSection("Jours précédents", null, "aucun"), el("p", "note-bas", "Les journées de plus d'une semaine se rangeront ici, mois par mois."));
    return s;
  }
  return replie("nutrition-historique", "Jours précédents", `${pluriel(jours, "jour noté", "jours notés")}`, () => contenuHistorique(mois), rendreNutrition);
}

LARGE.addEventListener("change", () => { if (ROUTE.vue === "nutrition") rendreNutrition(); });

function rendreNutrition() {
  if (enAttente("meals") || enAttente("settings")) { rendreSquelette("nutrition", "Nutrition"); return; }
  garderFocus(() => {
    const v = vueNutrition(), hote = $("vue-nutrition");
    hote.setAttribute("aria-busy", "false");
    const [total, repas, ajout, stock, sept, histo] = [blocTotal(v), sectionRepas(v), sectionAjout(v), sectionStock(), sectionSeptJours(v), sectionHistorique(v)];
    const corps = el("div", "nutrition-corps" + (UI.entree ? " cascade" : ""));
    if (LARGE.matches) {
      const jour = el("div", "colonne colonne--jour"), cote = el("div", "colonne colonne--cote");
      jour.append(...cascade([total, repas, sept]));
      cote.append(...cascade([ajout, stock, histo]));
      corps.append(cote, jour);
    } else corps.append(...cascade([total, repas, ajout, stock, sept, histo]));
    vider(hote, teteNutrition(v), corps);
  });
}
