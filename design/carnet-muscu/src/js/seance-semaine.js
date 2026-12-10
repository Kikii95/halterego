// Bande de la semaine : sept jours (faite, en cours, prévue, manquée, repos). Toucher un jour ouvre son planning.
const ETATS_JOUR = {
  faite: { mot: "faite", signe: "rond", ton: "signal" },
  "en-cours": { mot: "en cours", signe: "anneau", ton: "signal" },
  prevue: { mot: "prévue", signe: "anneau" },
  manquee: { mot: "manquée", signe: "croix" },
  repos: { mot: "repos", signe: "trait" },
};
const DUREE_ANNULER_MS = 6000;

function celluleJour(j, v, i) {
  const ouvert = UI.jourOuvert === j.jour, etat = ETATS_JOUR[j.etat];
  const b = bouton("jour-" + j.jour, "jour jour--" + j.etat + (j.estAujourdHui ? " jour--aujourdhui" : "") + (j.jour === v.jour ? " jour--affiche" : ""));
  b.style.setProperty("--i", String(i));
  b.setAttribute("aria-expanded", String(ouvert));
  b.setAttribute("aria-controls", "panneau-jour");
  const nom = j.seances[0] ? nomProgramme(j.seances[0].session, v.liste) : j.prevu ? nomProgramme(j.prevu, v.liste) : "";
  b.setAttribute("aria-label", `${majuscule(dateLongue(j.jour))} : ${etat.mot}${nom ? ", " + nom : ""}`);
  const marque = el("span", "jour__marque jour__marque--" + j.etat);
  marque.setAttribute("aria-hidden", "true");
  b.append(etiquette(initialeJour(j.jour)), el("span", "jour__numero chiffre", numeroJour(j.jour)), marque, el("span", "jour__nom", nom ? nomCourt(nom) : etat.mot));
  b.addEventListener("click", () => { UI.jourOuvert = ouvert ? null : j.jour; rendreSeance(); });
  return b;
}

function choixPlanning(j, v) {
  const nomJour = majuscule(dateMidi(j.jour).toLocaleDateString("fr-FR", { weekday: "long", timeZone: "UTC" }));
  const groupe = el("div", "choix");
  groupe.setAttribute("role", "group");
  groupe.setAttribute("aria-labelledby", "planning-titre");
  const options = [["", "Repos"], ...v.liste.map(p => [p.cle, p.name])];
  for (const [cle, libelle] of options) {
    const b = bouton(`plan-${j.dw}-${cle || "repos"}`, "choix__bouton", libelle);
    b.setAttribute("aria-pressed", String((j.prevu || "") === cle));
    b.addEventListener("click", async () => { await planifier(j.dw, cle); rendreSeance(); });
    groupe.append(b);
  }
  const legende = el("p", "panneau__legende", `Programme du ${nomJour.toLowerCase()}, chaque semaine`);
  legende.id = "planning-titre";
  return [legende, groupe];
}

function ligneSeanceJour(s, v) {
  const n = Object.values(s.sets || {}).reduce((t, a) => t + seriesFaites(a).length, 0);
  const ligne = el("div", "jour-seance");
  const texte = el("p", "jour-seance__texte");
  texte.append(el("strong", "", nomProgramme(s.session, v.liste)), el("span", "chiffre", " · " + pluriel(n, "série", "séries") + (s.done ? "" : " · pas terminée")));
  const ouvrir = bouton("ouvrir-" + s.id, "btn btn--contour", "Ouvrir");
  ouvrir.addEventListener("click", () => { choisirJour(s.date); UI.prog = s.session; UI.jourOuvert = null; rendreSeance(); });
  const suppr = bouton("supprimer-" + s.id, "btn btn--alerte", "Supprimer");
  suppr.addEventListener("click", () => {
    const annuler = supprimerSeance(s.id);
    rendreSeance();
    if (annuler) annoncer("Séance supprimée.", async () => { await annuler(); rendreSeance(); }, DUREE_ANNULER_MS);
  });
  const actions = el("div", "jour-seance__actions");
  actions.append(ouvrir, suppr);
  ligne.append(texte, actions);
  return ligne;
}

function panneauJour(v) {
  const j = v.semaine.find(x => x.jour === UI.jourOuvert);
  if (!j) return null;
  const p = el("div", "panneau-jour surface");
  p.id = "panneau-jour";
  p.setAttribute("role", "region");
  p.setAttribute("aria-labelledby", "panneau-jour-titre");
  const tete = el("div", "panneau-jour__tete");
  const titre = el("h3", "panneau-jour__titre", majuscule(dateLongue(j.jour)));
  titre.id = "panneau-jour-titre";
  const etat = ETATS_JOUR[j.etat];
  const fermer = bouton("jour-fermer", "btn-picto");
  fermer.setAttribute("aria-label", "Fermer le jour");
  fermer.append(picto("fermer"));
  fermer.addEventListener("click", () => { UI.jourOuvert = null; rendreSeance(); $("jour-" + j.jour)?.focus(); });
  tete.append(titre, pastille(etat.mot, etat.signe, etat.ton), fermer);
  p.append(tete, ...choixPlanning(j, v), ...j.seances.map(s => ligneSeanceJour(s, v)));
  if (!j.seances.length && j.jour <= v.aujourdHui && j.jour !== v.jour) {
    const saisir = bouton("saisir-" + j.jour, "btn btn--contour", "Saisir une séance ce jour-là");
    saisir.addEventListener("click", () => { choisirJour(j.jour); UI.jourOuvert = null; rendreSeance(); });
    p.append(saisir);
  }
  p.addEventListener("keydown", e => { if (e.key === "Escape") fermer.click(); });
  return p;
}

function rendreSemaine(v) {
  const hote = $("seance-semaine");
  const debut = v.semaine[0].jour, fin = v.semaine[v.semaine.length - 1].jour;
  const jours = el("div", "semaine__jours" + (UI.entree ? " cascade" : ""));
  jours.setAttribute("role", "group");
  jours.setAttribute("aria-label", `Semaine du ${dateCourte(debut)} au ${dateCourte(fin)}`);
  jours.append(...v.semaine.map((j, i) => celluleJour(j, v, i)));
  vider(hote, jours, panneauJour(v));
}
