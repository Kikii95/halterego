// Suivi, premier étage : la semaine en cours (séances, séries par muscle contre le repère 10 à 20) et la pesée du matin
// (un champ, facultative, rien qui culpabilise), sa tendance et le repère du coach. Écrit `weights/w<date>` : {date, kg, ts}.
const UIS = { exercice: null, toutExercice: false, moisVus: 0, seanceOuverte: null, statutPesee: null };
const POIDS_PLAUSIBLE = { min: 25, max: 300 };
const JOURS_COURBE = 56;
const DECIMALES_POIDS = 1;
const COURBE = { largeur: 100, hauteur: 40 };

function enregistrerPesee(kg) {
  const jour = aujourdHui();
  return ecrireDoc("weights", "w" + jour, { date: jour, kg, ts: maintenant() });
}

function blocSemaine(b) {
  const s = el("section", "semaine-bilan surface surface--active");
  s.setAttribute("aria-labelledby", "suivi-semaine-titre");
  s.dataset.lueur = "";
  const t = etiquette("Séances cette semaine");
  t.id = "suivi-semaine-titre";
  const grand = el("p", "chiffre-principal");
  grand.append(el("span", "chiffre-principal__valeur", nombre(b.faites)), el("span", "unite", b.prevues ? `sur ${nombre(b.prevues)} prévues` : "séances"));
  const jours = el("div", "semaine-points");
  jours.setAttribute("aria-hidden", "true");
  for (const j of b.jours) {
    const c = el("span", "semaine-points__jour");
    c.append(el("span", "etiquette", initialeJour(j.jour).slice(0, 1)), el("span", "point" + (j.seances.length ? " point--plein" : j.prevu ? " point--prevu" : " point--repos")));
    jours.append(c);
  }
  s.append(t, grand, jours, lecture([["Séries cette semaine", nombre(b.series)], ["Muscles dans le repère", `${b.muscles.filter(m => m.zone === "dans").length} / ${b.muscles.length}`]]));
  return s;
}

function blocMuscles(b) {
  const s = el("section", "muscles surface");
  s.setAttribute("aria-labelledby", "suivi-muscles-titre");
  s.append(enteteSection("Séries par muscle", "suivi-muscles-titre", `repère ${REPERE_SERIES.bas} à ${REPERE_SERIES.haut} / semaine`));
  if (!b.series) { s.append(el("p", "vide vide--compact", `Aucune série validée cette semaine. Chaque série se range ici sous son muscle, contre le repère de ${REPERE_SERIES.bas} à ${REPERE_SERIES.haut} par semaine.`)); return s; }
  const liste = el("ul", "muscles__liste");
  for (const m of b.muscles) {
    const li = el("li", "muscle muscle--" + m.zone);
    const rail = el("span", "muscle__rail");
    rail.setAttribute("aria-hidden", "true");
    rail.style.setProperty("--bas", String(REPERE_SERIES.bas / REPERE_SERIES.echelle));
    rail.style.setProperty("--haut", String(REPERE_SERIES.haut / REPERE_SERIES.echelle));
    rail.style.setProperty("--part", String(Math.min(1, m.series / REPERE_SERIES.echelle)));
    rail.append(el("span", "muscle__zone"), el("span", "muscle__trait"));
    const mot = { sous: "sous le repère", dans: "dans le repère", "au-dessus": "au-dessus du repère" }[m.zone];
    li.append(el("span", "muscle__nom", m.muscle), rail, el("span", "muscle__valeur chiffre", nombre(m.series)), el("span", "sr-only", mot));
    liste.append(li);
  }
  s.append(liste, el("p", "note-bas", "La bande claire marque 10 à 20 séries par semaine ; le trait devient blanc quand il y tombe."));
  return s;
}

function courbe(c, aujourdhui) {
  const boite = el("div", "courbe");
  boite.setAttribute("role", "img");
  const dernier = c.points[c.points.length - 1];
  boite.setAttribute("aria-label", `Poids sur ${JOURS_COURBE / JOURS_SEMAINE} semaines : ${c.points.length} pesées, dernière ${nombre(dernier.kg, DECIMALES_POIDS)} kg, moyenne glissante ${nombre(dernier.moy, DECIMALES_POIDS)} kg`);
  const L = COURBE.largeur, H = COURBE.hauteur;
  const svg = svgEl("svg", { viewBox: `0 0 ${L} ${H}`, preserveAspectRatio: "none", class: "courbe__svg", "aria-hidden": "true" });
  const pts = c.points.map(p => `${(p.x * L).toFixed(2)},${(p.ym * H).toFixed(2)}`);
  const premier = c.points[0];
  svg.append(
    svgEl("path", { class: "courbe__aire", d: `M${(premier.x * L).toFixed(2)},${H} L${pts.join(" L")} L${(dernier.x * L).toFixed(2)},${H} Z` }),
    svgEl("polyline", { class: "courbe__moyenne", points: pts.join(" "), "vector-effect": "non-scaling-stroke" }),
  );
  const zone = el("div", "courbe__zone");
  zone.append(svg);
  c.points.forEach((p, i) => {
    const d = el("span", "courbe__point" + (i === c.points.length - 1 ? " courbe__point--dernier" : ""));
    d.style.setProperty("--x", String(p.x));
    d.style.setProperty("--y", String(p.y));
    zone.append(d);
  });
  const echelle = el("div", "courbe__echelle chiffre");
  echelle.append(el("span", "", `${nombre(c.max, DECIMALES_POIDS)} kg`), el("span", "", `${nombre(c.min, DECIMALES_POIDS)} kg`));
  const dates = el("div", "courbe__dates chiffre");
  dates.append(el("span", "", dateCourte(c.debut)), el("span", "", dernier.date === aujourdhui ? "dernière pesée : aujourd'hui" : "dernière pesée : " + dateCourte(dernier.date)));
  boite.append(echelle, zone, dates);
  return boite;
}

function texteRepere(t) {
  if (t.assez) return `Écart sur deux semaines : ${t.ecart >= 0 ? "+" : "−"}${nombre(Math.abs(t.ecart), 2)} kg → ${t.repere.texte}.`;
  const manque = [t.manqueRecente ? `${pluriel(t.manqueRecente, "pesée", "pesées")} cette semaine` : "", t.manquePrecedente ? `${pluriel(t.manquePrecedente, "pesée", "pesées")} la semaine d'avant` : ""].filter(Boolean).join(" et ");
  return `Le repère du coach demande 3 pesées sur chacune des deux dernières semaines : il manque ${manque}.`;
}

function blocPesee() {
  const jour = aujourdHui(), t = tendancePoids(D.weights, jour), c = courbePoids(D.weights, jour, JOURS_COURBE);
  const duJour = D.weights.find(p => p.date === jour);
  const s = el("section", "pesee surface");
  s.setAttribute("aria-labelledby", "suivi-pesee-titre");
  s.append(enteteSection("Pesée du matin", "suivi-pesee-titre", t.moy7 == null ? "" : `moyenne 7 j · ${nombre(t.moy7, DECIMALES_POIDS)} kg`));
  const f = el("form", "pesee__form");
  f.id = "pesee-form";
  f.noValidate = true;
  const ok = bouton("pesee-enregistrer", "btn btn--inverse", duJour ? "Corriger la pesée" : "Enregistrer la pesée");
  ok.type = "submit";
  f.append(champSaisie({ id: "pesee-kg", libelle: "Poids ce matin (kg)", valeur: duJour ? enSaisie(duJour.kg) : "", mode: "decimal", cls: "champ--nombre champ--pesee", indice: "facultatif" }), ok);
  f.addEventListener("submit", async e => {
    e.preventDefault();
    const kg = nombreSaisi(valeurDe("pesee-kg"));
    if (kg == null || kg < POIDS_PLAUSIBLE.min || kg > POIDS_PLAUSIBLE.max) { UIS.statutPesee = { texte: "Note ton poids en kilos, par exemple 64,5." }; rendreSuivi(); return; }
    oublier("pesee-kg");
    UIS.statutPesee = { texte: `Pesée du jour notée : ${nombre(kg, DECIMALES_POIDS)} kg.`, ok: true };
    await enregistrerPesee(arrondi(kg, DECIMALES_POIDS));
    rendreSuivi();
  });
  const statut = el("p", "statut" + (UIS.statutPesee && UIS.statutPesee.ok ? " statut--ok" : ""), UIS.statutPesee ? UIS.statutPesee.texte : "");
  statut.id = "pesee-statut";
  statut.setAttribute("role", "status");
  s.append(f, statut);
  if (c.points.length) s.append(courbe(c, jour));
  else s.append(el("p", "vide vide--compact", "Aucune pesée sur les huit dernières semaines. Une pesée le matin, à jeun, suffit : la courbe se dessine dès la première."));
  s.append(el("p", "repere-coach", texteRepere(t)));
  if (t.assez) {
    s.append(calculDeplie("suivi-repere-calcul", [["Moyenne des 7 derniers jours", `${nombre(t.moy7, 2)} kg`], ["Moyenne des 7 jours d'avant", `${nombre(t.moyPrec, 2)} kg`, "−"],
      ["Écart", `${t.ecart >= 0 ? "+" : "−"}${nombre(Math.abs(t.ecart), 2)} kg`, "="]],
    "Moins de +0,5 kg en deux semaines : +200 kcal ; plus de +1 kg : −150 kcal ; sinon ne rien toucher.", rendreSuivi));
  }
  return s;
}
