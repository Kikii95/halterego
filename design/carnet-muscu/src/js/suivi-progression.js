// Suivi, deuxième étage : progression par exercice (force max estimée dépliée), huit semaines (régularité, tonnage),
// nutrition des sept derniers jours.
const LIGNES_EXERCICE = 10;
const SEMAINES_SUIVI = 8;

function choixExercice(ids, cat) {
  const label = el("label", "champ-libelle");
  const sel = el("select", "champ champ--select");
  sel.id = "suivi-exercice";
  const liste = actifs().liste, places = new Set();
  for (const p of liste) {
    const groupe = el("optgroup");
    groupe.label = p.name;
    for (const brut of p.ex) for (const e of [brut, brut.alt ? { ...brut, ...brut.alt } : null]) {
      if (!e || !e.id || !ids.includes(e.id) || places.has(e.id)) continue;
      places.add(e.id);
      const o = el("option", "", e.n);
      o.value = e.id;
      groupe.append(o);
    }
    if (groupe.children.length) sel.append(groupe);
  }
  const autres = ids.filter(id => !places.has(id));
  if (autres.length) {
    const groupe = el("optgroup");
    groupe.label = "Anciens exercices";
    groupe.append(...autres.map(id => { const o = el("option", "", cat[id].n); o.value = id; return o; }));
    sel.append(groupe);
  }
  sel.value = UIS.exercice;
  sel.addEventListener("change", () => { UIS.exercice = sel.value; UIS.toutExercice = false; rendreSuivi(); });
  label.append(el("span", "", "Exercice"), sel);
  return label;
}

function ligneExercice(p) {
  const l = el("li", "prog-ligne" + (p.record ? " prog-ligne--record" : ""));
  const rail = el("span", "prog-ligne__rail");
  rail.append(trace(p.part, p.record ? "trace--atteinte" : ""));
  const ecart = p.ecart == null || Math.abs(p.ecart) < 0.05 ? "" : `${p.ecart > 0 ? "+" : "−"}${nombre(Math.abs(p.ecart), 1)}`;
  l.append(el("span", "prog-ligne__date chiffre", dateCourte(p.date).replace(".", "")), el("span", "prog-ligne__texte chiffre", p.texte), rail,
    el("span", "prog-ligne__max chiffre", nombre(p.max, 1)), el("span", "prog-ligne__ecart chiffre", ecart));
  if (p.record) l.append(el("span", "sr-only", "meilleure séance"));
  return l;
}

function blocProgression(cat) {
  const s = el("section", "progression surface");
  s.setAttribute("aria-labelledby", "suivi-progression-titre");
  const ids = exercicesNotes(D.logs, cat);
  s.append(enteteSection("Progression par exercice", "suivi-progression-titre", ids.length ? pluriel(ids.length, "exercice noté", "exercices notés") : ""));
  if (!ids.length) { s.append(el("p", "vide vide--compact", "Aucune série validée pour l'instant. Valide tes séries dans Séance : chaque exercice aura ici sa courbe de force.")); return s; }
  if (!ids.includes(UIS.exercice)) UIS.exercice = ids[0];
  const e = cat[UIS.exercice], points = historiqueExercice(D.logs, UIS.exercice, e), d = points[0];
  s.append(choixExercice(ids, cat));
  const unite = e.unit === "s" ? "s" : "kg";
  const chiffre = el("p", "progression__chiffre");
  chiffre.append(el("span", "chiffre", nombre(d.max, 1)), el("span", "unite", `${unite} · force max estimée, ${dateCourte(d.date)}`));
  s.append(chiffre);
  if (d.kg > 0) {
    s.append(calculDeplie("suivi-force-calcul", [[`Meilleure série du ${dateCourte(d.date)}`, `${nombre(d.kg, 1)} kg × ${nombre(d.reps)}`],
      ["Charge × (1 + reps / 30)", `${nombre(d.kg, 1)} × (1 + ${nombre(d.reps)} / 30)`], ["Force max estimée", `${nombre(d.max, 1)} kg`, "="]],
    "Formule d'Epley : une estimation, pas un essai à une répétition. Sans charge, ce sont les reps (ou les secondes).", rendreSuivi));
  }
  const vus = UIS.toutExercice ? points : points.slice(0, LIGNES_EXERCICE);
  const liste = el("ol", "prog-liste");
  liste.setAttribute("aria-label", `Séances de ${e.n}, la plus récente d'abord`);
  liste.append(...vus.map(ligneExercice));
  s.append(liste);
  if (points.length > vus.length) {
    const tout = bouton("suivi-exercice-tout", "btn btn--contour", `Afficher les ${nombre(points.length)} séances`);
    tout.addEventListener("click", () => { UIS.toutExercice = true; rendreSuivi(); });
    s.append(tout);
  }
  return s;
}

function etatSemaine(w, courante) {
  if (courante) return ["en cours", "semaine-ligne__etat"];
  if (w.prevues && w.seances >= w.prevues) return ["tenue", "semaine-ligne__etat semaine-ligne__etat--tenue"];
  return ["non tenue", "semaine-ligne__etat"];
}

function ligneSemaine(w) {
  const courante = w.lundi === lundiDe(aujourdHui()), li = el("li", "semaine-ligne" + (courante ? " semaine-ligne--courante" : ""));
  const points = el("span", "semaine-ligne__points");
  points.setAttribute("aria-hidden", "true");
  for (let k = 0; k < Math.max(w.prevues, w.seances); k++) points.append(el("span", "point" + (k < w.seances ? " point--plein" : "")));
  const rail = el("span", "semaine-ligne__rail");
  rail.append(trace(w.part));
  const [mot, cls] = etatSemaine(w, courante);
  li.append(el("span", "semaine-ligne__date chiffre", courante ? "cette sem." : "sem. " + dateCourte(w.lundi).replace(".", "")), points,
    el("span", "sr-only", `${w.seances} séances sur ${w.prevues} prévues`), rail, el("span", "semaine-ligne__tonnage chiffre", `${nombre(Math.round(w.tonnage))} kg`), el("span", cls, mot));
  return li;
}

function blocSemaines() {
  const s = el("section", "semaines surface");
  s.setAttribute("aria-labelledby", "suivi-semaines-titre");
  const semaines = semainesPassees(aujourdHui(), D.logs, D.plan, SEMAINES_SUIVI), finies = semaines.slice(1);
  const tenues = finies.filter(x => x.prevues && x.seances >= x.prevues).length;
  s.append(enteteSection("Huit semaines", "suivi-semaines-titre", `${pluriel(tenues, "semaine tenue", "semaines tenues")} sur ${nombre(finies.length)} finies`));
  if (!semaines.some(w => w.seances)) { s.append(el("p", "vide vide--compact", "Aucune séance sur les huit dernières semaines. La régularité et le tonnage de chaque semaine s'afficheront ici.")); return s; }
  const liste = el("ol", "semaines__liste");
  liste.append(...semaines.map(ligneSemaine));
  const prevues = semaines[0].prevues;
  const regle = prevues ? `Semaine tenue : au moins ${pluriel(prevues, "séance notée", "séances notées")}, autant que de jours prévus au planning actuel. La semaine en cours n'est pas encore comptée.`
    : "Aucun jour prévu au planning : aucune semaine n'est à tenir.";
  s.append(liste, el("p", "note-bas", regle), el("p", "note-bas", "Points : séances notées. Trait : tonnage de la semaine (charge × reps), face à la plus lourde."));
  return s;
}

function blocNutritionSemaine() {
  const ctx = contexteNutrition(), m = moyennes(joursSuivis(D.meals, JOURS_SEMAINE, ctx)), objectif = objectifDuJour(D.S, aujourdHui(), ctx);
  const s = el("section", "nutri-semaine surface");
  s.setAttribute("aria-labelledby", "suivi-nutrition-titre");
  s.append(enteteSection("Nutrition sur 7 jours", "suivi-nutrition-titre", `${m.suivis} / ${m.sur} jours notés`));
  s.append(lecture([["Moyenne par jour noté", m.kcal == null ? "–" : `${nombre(Math.round(m.kcal))} kcal`], ["Objectif de base", `${nombre(objectif.base)} kcal`],
    ["Protéines par jour noté", m.prot == null ? "–" : `${nombre(Math.round(m.prot))} / ${nombre(objectif.prot)} g`]]));
  const lien = el("a", "lien-bouton", "Voir le détail dans Nutrition");
  lien.href = "#nutrition";
  lien.id = "suivi-vers-nutrition";
  s.append(lien);
  return s;
}
