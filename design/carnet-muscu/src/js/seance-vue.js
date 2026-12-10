// Vue Séance : en-tête et réglet, liste des étapes (une seule dépliée), fin de séance, notes. Événements délégués.
const LARGE = matchMedia("(min-width: 64em)");
const MINUTES = 60000;
const DUREE_MAX_PLAUSIBLE_MIN = 300;

function rendreTete(v) {
  const p = v.progression;
  const etat = v.terminee ? ["terminée", "rond", "signal"] : v.log ? ["en cours", "anneau", "signal"] : ["à commencer", "anneau", ""];
  const ligne = el("div", "seance-tete__ligne");
  const textes = el("div", "seance-tete__textes");
  const h1 = el("h1", "titre-ecran", v.programme.name);
  h1.id = "seance-titre";
  const date = el("p", "seance-tete__date");
  const changer = bouton("seance-changer", "lien-bouton", UI.reglage ? "Fermer" : "Changer");
  changer.setAttribute("aria-expanded", String(UI.reglage));
  changer.setAttribute("aria-controls", "seance-reglage");
  date.append(document.createTextNode(majuscule(dateLongue(v.jour)) + (v.jour === v.aujourdHui ? " · aujourd'hui" : "")), changer);
  textes.append(h1, date);
  ligne.append(textes);
  if (!v.log || v.terminee) ligne.append(pastille(...etat));
  const lecture = `séance · ${p.faites} / ${p.total} séries`;
  vider($("seance-tete"), ligne, UI.reglage ? reglageSeance(v) : null, reglet(p.part, lecture, "seance-lecture"));
}

function reglageSeance(v) {
  const boite = el("div", "reglage surface");
  boite.id = "seance-reglage";
  const label = el("label", "champ-libelle", "Date de la séance");
  const date = el("input", "champ champ--date");
  Object.assign(date, { type: "date", id: "seance-date", value: v.jour, max: v.aujourdHui });
  label.append(date);
  const titre = el("p", "panneau__legende", "Programme");
  titre.id = "seance-programmes-titre";
  const choix = el("div", "choix");
  choix.setAttribute("role", "group");
  choix.setAttribute("aria-labelledby", titre.id);
  for (const p of v.liste) {
    const b = bouton("programme-" + p.cle, "choix__bouton", p.name);
    b.setAttribute("aria-pressed", String(p.cle === v.programme.cle));
    b.dataset.programme = p.cle;
    choix.append(b);
  }
  boite.append(label, titre, choix);
  return boite;
}

function ligneEtape(et, v, i) {
  const finie = etapeFinie(et, v.log), courante = v.courante && v.courante.cle === et.cle;
  const b = bouton("etape-" + et.cle, "etape" + (finie ? " etape--finie" : "") + (courante ? " etape--courante" : ""));
  b.dataset.etape = et.cle;
  b.style.setProperty("--i", String(i));
  if (courante) b.setAttribute("aria-current", "step");
  const index = et.superset ? "SS" : et.items[0].n ? pad2(et.items[0].n) : "—";
  const noms = et.items.map(it => it.e.n).join(" + ");
  const faites = et.items.reduce((t, it) => t + faitesDe(it.e, v.log), 0), cible = et.items.reduce((t, it) => t + cibleSeries(it.e), 0);
  const points = el("span", "etape__points");
  points.setAttribute("aria-hidden", "true");
  for (let k = 0; k < cible; k++) points.append(el("span", "point" + (k < faites ? " point--plein" : "")));
  b.setAttribute("aria-label", `${noms} : ${faites} séries faites sur ${cible}`);
  b.append(el("span", "etape__index chiffre", index), el("span", "etape__nom", noms), points, el("span", "etape__compte chiffre", `${faites} / ${cible}`));
  return b;
}

function ficheFin(v) {
  const log = v.log, fiche = el("section", "fiche-fin surface");
  fiche.id = "fiche-fin";
  const minutes = log && log.end && log.start ? Math.round((log.end - log.start) / MINUTES) : null;
  const plausible = minutes != null && minutes > 0 && minutes < DUREE_MAX_PLAUSIBLE_MIN;
  fiche.append(etiquette(v.terminee ? "Séance terminée" : "Toutes les séries sont faites"));
  const grand = el("p", "fiche-fin__chiffre chiffre-principal");
  grand.append(document.createTextNode(plausible ? nombre(minutes) : nombre(v.progression.faites)), el("span", "unite", plausible ? "min" : "séries"));
  const lectures = el("dl", "lecture");
  const ajouter = (t, d) => { const l = el("div", "lecture__ligne"); l.append(el("dt", "", t), el("dd", "chiffre", d)); lectures.append(l); };
  ajouter("Séries", `${v.progression.faites} / ${v.progression.total}`);
  ajouter("Volume", `${nombre(volume(log))} kg`);
  fiche.append(grand, lectures);
  if (!v.terminee) fiche.append(el("p", "astuce", "Ajoute une note si besoin, puis termine la séance."));
  return fiche;
}

const LIGNES_SQUELETTE = 6;
function rendreAttente() {
  const bloc = cls => { const b = el("div", "squelette " + cls); b.setAttribute("aria-hidden", "true"); return b; };
  const titre = el("h1", "sr-only", "Séance : lecture du carnet…");
  titre.id = "seance-titre";
  vider($("seance-tete"), titre, bloc("squelette--titre"));
  const jours = el("div", "semaine__jours");
  jours.append(...Array.from({ length: JOURS_SEMAINE }, () => bloc("squelette--jour")));
  vider($("seance-semaine"), jours);
}
function squelette() {
  return Array.from({ length: LIGNES_SQUELETTE }, (_, i) => { const l = el("div", "etape squelette"); l.style.setProperty("--i", String(i)); l.setAttribute("aria-hidden", "true"); return l; });
}

function rendreListe(v) {
  const liste = $("seance-liste"), large = LARGE.matches;
  liste.setAttribute("aria-busy", String(enAttente("logs")));
  if (enAttente("logs")) { vider(liste, squelette()); vider($("seance-detail")); return; }
  const noeuds = [];
  v.etapes.forEach((et, i) => {
    if (et.nouvelleZone) noeuds.push(etiquette(et.zone, "zone"));
    const ouverte = v.courante && v.courante.cle === et.cle;
    noeuds.push(ouverte && !large ? carteEtape(et, v) : ligneEtape(et, v, i));
  });
  liste.classList.toggle("cascade", UI.entree);
  vider(liste, noeuds);
  const detail = v.courante ? (large ? carteEtape(v.courante, v) : null) : ficheFin(v);
  vider($("seance-detail"), detail);
}

function rendrePied(v) {
  const notes = $("seance-notes");
  if (document.activeElement !== notes) notes.value = (v.log && v.log.notes) || "";
  $("seance-terminer").hidden = v.terminee;
}

let trameSeance = 0;
function rendreSeance() {
  trameSeance = 0;
  const actif = document.activeElement && document.activeElement.id;
  const v = vueSeance();
  if (enAttente("logs")) rendreAttente(); else { rendreTete(v); rendreSemaine(v); }
  rendreListe(v);
  rendrePied(v);
  UI.allume = null;
  const cible = actif && $(actif);
  if (cible && document.activeElement !== cible) cible.focus({ preventScroll: true });
}
const saisieEnCours = () => { const a = document.activeElement; return !!a && /INPUT|TEXTAREA/.test(a.tagName) && $("vue-seance").contains(a); };
function demanderRenduSeance() {
  if (saisieEnCours()) { UI.differe = true; return; }
  if (!trameSeance) trameSeance = requestAnimationFrame(rendreSeance);
}

function surValider(b) {
  const ligne = b.closest(".serie"), exId = (ligne || b).dataset.ex, k = +(ligne || b).dataset.k;
  const v = vueSeance(), item = v.etapes.flatMap(et => et.items).find(it => it.e.id === exId);
  if (!item) return;
  const saisie = ligne ? { kg: $(`kg-${exId}-${k}`).value, reps: $(`reps-${exId}-${k}`).value, indice: $(`reps-${exId}-${k}`).placeholder } : {};
  const r = basculerSerie(item.e, k, saisie);
  if (r.refus) { $(`reps-${exId}-${k}`).focus(); poserStatutSeance("Note les reps de la série pour la valider."); return; }
  poserStatutSeance("");
  const etape = v.etapes.find(et => et.items.includes(item));
  if (r.fait && etapeFinie(etape, D.logs[v.id])) UI.choisie = null;
  if (r.repos) lancerRepos(r.repos.secondes, r.repos.libelle);
  rendreSeance();
  const suivant = document.querySelector(".valider--suivante") || $("seance-terminer");
  if (r.fait && suivant && !suivant.hidden) { suivant.focus({ preventScroll: true }); amenerEnVue(suivant); }
}

/** Le prochain geste reste sous le pouce : visible entre l'en-tête et le minuteur accroché en bas. */
function amenerEnVue(noeud) {
  const hauteur = sel => { const n = document.querySelector(sel); return n && !n.hidden ? n.getBoundingClientRect().height : 0; };
  const masqueBas = LARGE.matches ? 0 : hauteur(".navigation") + hauteur("#minuteur");
  const r = noeud.getBoundingClientRect();
  if (r.top < hauteur(".entete") || r.bottom > innerHeight - masqueBas) noeud.scrollIntoView({ block: "center" });
}

const poserStatutSeance = texte => { $("seance-statut").textContent = texte; };

function brancherSeance() {
  const vue = $("vue-seance");
  vue.addEventListener("click", e => {
    const b = e.target.closest("button");
    if (!b) return;
    if (b.classList.contains("valider") || b.id.startsWith("valider-")) return surValider(b);
    if (b.dataset.etape) { UI.choisie = b.dataset.etape; rendreSeance(); $("carte-" + b.dataset.etape)?.scrollIntoView({ block: "nearest" }); return; }
    if (b.dataset.variante) { basculerVariante(b.dataset.variante); rendreSeance(); return; }
    if (b.dataset.programme) { choisirProgrammeSeance(b.dataset.programme); rendreSeance(); return; }
    if (b.id === "seance-changer") { UI.reglage = !UI.reglage; rendreSeance(); }
  });
  vue.addEventListener("input", e => {
    const t = e.target, ligne = t.closest(".serie");
    if (t.id === "seance-notes") { noter(t.value); return; }
    if (ligne) UI.brouillons.set(cleBrouillon(ligne.dataset.ex, +ligne.dataset.k, t.classList.contains("champ--kg") ? "kg" : "reps"), t.value);
  });
  vue.addEventListener("change", e => {
    const t = e.target, ligne = t.closest(".serie");
    if (t.id === "seance-date" && t.value) { choisirJour(t.value); rendreSeance(); return; }
    if (ligne) corrigerSerie(ligne.dataset.ex, +ligne.dataset.k, t.classList.contains("champ--kg") ? "kg" : "reps", t.value);
  });
  vue.addEventListener("focusout", () => setTimeout(() => { if (UI.differe && !saisieEnCours()) { UI.differe = false; rendreSeance(); } }));
  $("seance-terminer").addEventListener("click", () => {
    if (!terminerSeance()) { poserStatutSeance("Aucune série validée pour cette séance : rien à terminer."); return; }
    arreterRepos();
    UI.choisie = null;
    poserStatutSeance("");
    rendreSeance();
    $("fiche-fin")?.scrollIntoView({ block: "nearest" });
  });
  LARGE.addEventListener("change", () => rendreSeance());
}
