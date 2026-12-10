// L'étape dépliée : un exercice (ou un superset), ses séries, la dernière fois, la variante si le poste est pris.
const RECHERCHE_IMAGES = "https://www.google.com/search?tbm=isch&q=";
const pad2 = n => String(n).padStart(2, "0");

function valeurSerie(e, k, sets, dern) {
  const c = sets[k] || {}, prev = dern ? dern.series[k] || dern.series[0] : null;
  const brouillonKg = UI.brouillons.get(cleBrouillon(e.id, k, "kg"));
  const kg = c.done ? c.kg : brouillonKg ?? c.kg ?? (sets[k - 1] && sets[k - 1].kg) ?? (prev && prev.kg) ?? e.kg ?? 0;
  const reps = c.done ? c.reps : UI.brouillons.get(cleBrouillon(e.id, k, "reps")) ?? c.reps ?? "";
  const indice = prev && prev.reps != null ? String(prev.reps) : `${e.lo}-${e.hi}`;
  return { kg, reps, indice, fait: !!c.done };
}

function champ(id, cls, valeur, attrs) {
  const i = el("input", "champ " + cls);
  Object.assign(i, { id, type: "number", value: valeur == null ? "" : String(valeur) });
  for (const [k, v] of Object.entries(attrs)) i.setAttribute(k, v);
  return i;
}

function ligneSerie(e, k, contexte) {
  const val = valeurSerie(e, k, contexte.sets, contexte.dern), suivante = !val.fait && k === contexte.prochaine;
  const ligne = el("div", "serie" + (val.fait ? " serie--faite" : "") + (suivante ? " serie--suivante" : ""));
  Object.assign(ligne.dataset, { ex: e.id, k: String(k) });
  const u = e.unit === "s" ? "s" : "reps";
  const kg = champ(`kg-${e.id}-${k}`, "champ--kg", val.kg, { inputmode: "decimal", step: "0.5", min: "0", "aria-label": `Charge de la série ${k + 1}, en kg` });
  const reps = champ(`reps-${e.id}-${k}`, "champ--reps", val.reps, { inputmode: "numeric", min: "0", placeholder: val.indice, "aria-label": `${u === "s" ? "Secondes" : "Reps"} de la série ${k + 1}` });
  const v = bouton(`valider-${e.id}-${k}`, "valider" + (suivante ? " valider--suivante" : ""));
  v.setAttribute("aria-pressed", String(val.fait));
  v.setAttribute("aria-label", val.fait ? `Annuler la validation de la série ${k + 1}` : `Valider la série ${k + 1}`);
  const point = el("span", "point" + (UI.allume === cleBrouillon(e.id, k, "point") ? " point--allume" : ""));
  v.append(suivante ? picto("valider") : point);
  ligne.append(etiquette(`Série ${k + 1}`, "serie__nom"), kg, el("span", "serie__fois", "×"), reps, v);
  return ligne;
}

function enteteExercice(it) {
  const e = it.e, u = e.unit === "s" ? "s" : "reps";
  const tete = el("div", "exo__tete");
  const titre = el("div", "exo__titre");
  titre.append(el("span", "exo__index chiffre", pad2(it.n)), el("h2", "exo__nom", e.n));
  const lien = el("a", "lien-photo");
  Object.assign(lien, { href: RECHERCHE_IMAGES + encodeURIComponent(e.q || e.n), target: "_blank", rel: "noopener", id: "photo-" + e.id });
  lien.append(document.createTextNode("Photo"), picto("externe"));
  lien.setAttribute("aria-label", `Photo de l'exercice ${e.n} (nouvel onglet)`);
  tete.append(titre, lien);
  const consigne = `${e.s} × ${e.lo}-${e.hi} ${u}` + (e.rest ? ` · repos ${e.rest} s` : " · enchaîne");
  return [tete, etiquette(consigne, "exo__consigne chiffre")];
}

function lectureDerniere(e, dern) {
  const p = el("p", "derniere");
  if (!dern) { p.append(el("span", "derniere__vide", "Première fois : charge de départ à tester.")); return p; }
  p.append(etiquette(`Dernière fois · ${dateCourte(dern.log.date)}`), el("span", "derniere__valeur chiffre", resumeSeries(e, dern.series)));
  const c = conseil(e, dern.series);
  if (c) p.append(pastille(c.texte, c.ton === "monter" ? "losange" : "rond", c.ton === "monter" ? "signal" : ""));
  return p;
}

function blocExercice(it, v) {
  const e = it.e, sets = (v.log && v.log.sets && v.log.sets[e.id]) || [];
  const bloc = el("section", "exo");
  bloc.setAttribute("aria-labelledby", "nom-" + e.id);
  if (e.chk) return blocCoche(it, sets, bloc);
  const dern = derniereFois(D.logs, e.id, v.jour, v.id);
  const prochaine = Array.from({ length: e.s }, (_, k) => k).find(k => !(sets[k] && sets[k].done));
  const contexte = { sets, dern, prochaine };
  const series = el("div", "series");
  const tete = el("div", "series__tete");
  tete.setAttribute("aria-hidden", "true");
  tete.append(el("span"), etiquette("kg"), el("span"), etiquette(e.unit === "s" ? "s" : "reps"));
  series.append(tete, ...Array.from({ length: e.s }, (_, k) => ligneSerie(e, k, contexte)));
  bloc.append(...enteteExercice(it), lectureDerniere(e, dern), series, el("p", "astuce", e.tip || ""));
  if (it.base.alt) bloc.append(boutonVariante(it));
  bloc.querySelector(".exo__nom").id = "nom-" + e.id;
  return bloc;
}

function blocCoche(it, sets, bloc) {
  const e = it.e, fait = !!(sets[0] && sets[0].done);
  const nom = el("h2", "exo__nom", e.n);
  nom.id = "nom-" + e.id;
  const b = bouton(`valider-${e.id}-0`, "btn " + (fait ? "btn--contour btn--allume" : "btn--inverse"), fait ? "Fait" : "Marquer fait");
  b.setAttribute("aria-pressed", String(fait));
  b.prepend(picto("valider"));
  Object.assign(b.dataset, { ex: e.id, k: "0" });
  bloc.classList.add("exo--coche");
  bloc.append(nom, el("p", "exo__sous", e.sub || ""), el("p", "astuce", e.tip || ""), b);
  return bloc;
}

function boutonVariante(it) {
  const pris = it.e !== it.base;
  const b = bouton("variante-" + it.base.id, "btn btn--contour btn--variante");
  b.append(picto("variante"), document.createTextNode(pris ? `Revenir à : ${it.base.n}` : `Poste pris ? Passer à : ${it.base.alt.n}`));
  b.dataset.variante = it.base.id;
  return b;
}

/** La carte de l'étape courante : filet de signal en tête, le superset annoncé une fois. */
function carteEtape(et, v) {
  const carte = el("article", "carte-exo surface surface--active");
  carte.id = "carte-" + et.cle;
  carte.dataset.lueur = "";
  if (et.superset) carte.append(pastille("Superset · enchaîne les deux, repos après le duo", "losange", "signal"));
  carte.append(...et.items.map(it => blocExercice(it, v)));
  return carte;
}
