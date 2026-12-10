// Repères, volet « Études » : la règle des fourchettes, le classement des leviers, puis une section repliée par thème
// (verdict, tableau des options, ce que montrent les études, limites, « Pour toi », sources citées en fin de section).
const ETUDES_SECTIONS = [...ETUDES_SECTIONS_1, ...ETUDES_SECTIONS_2];
const UIE = { ancreLue: undefined };
const TONS_AVIS = { g: ["rond", "recommandé"], o: ["anneau", "second choix"], r: ["croix", "à éviter"] };
const SIGNES_NIVEAU = { solide: "rond", moyen: "anneau", faible: "trait" };
const PREUVES = { solide: "preuve solide", moyen: "preuve moyenne", faible: "preuve faible" };
const SOMMAIRE_COURT = { regle: "Ta règle", surplus: "Surplus", prot: "Protéines", volume: "Volume", freq: "Fréquence", echec: "Échec", charge: "Charges", tempo: "Tempo", repos: "Repos", superset: "Supersets", sources: "Sources" };
const idEtude = id => "etude-" + id;

function avis(mot, ton) {
  const [signe, sens] = TONS_AVIS[ton] || TONS_AVIS.o, a = el("span", "avis avis--" + ton);
  const s = el("i", "signe signe--" + signe);
  s.setAttribute("aria-hidden", "true");
  a.append(s, el("span", "", mot), el("span", "sr-only", ` (${sens})`));
  return a;
}

function tableauEtude(e) {
  if (LARGE.matches) {
    const t = el("table", "etude-table"), tete = el("tr");
    tete.append(...e.colonnes.map(c => { const th = el("th", "", c); th.scope = "col"; return th; }));
    const corps = el("tbody");
    for (const l of e.lignes) {
      const tr = el("tr"), th = el("th", "", l[0]);
      th.scope = "row";
      tr.append(th, ...l.slice(1, -1).map(c => el("td", "", c)));
      const fin = el("td");
      fin.append(avis(...l[l.length - 1]));
      tr.append(fin);
      corps.append(tr);
    }
    const thead = el("thead");
    thead.append(tete);
    t.append(thead, corps);
    return t;
  }
  const liste = el("ul", "etude-cartes");
  for (const l of e.lignes) {
    const li = el("li", "etude-carte"), dl = el("dl", "etude-carte__lignes");
    l.slice(1, -1).forEach((c, i) => { const d = el("div"); d.append(el("dt", "", e.colonnes[i + 1]), el("dd", "", c)); dl.append(d); });
    li.append(el("p", "etude-carte__option", l[0]), dl, avis(...l[l.length - 1]));
    liste.append(li);
  }
  return liste;
}

function sourcesDe(numeros, titre) {
  const boite = el("div", "etude-sources");
  boite.append(etiquette(titre));
  const ol = el("ol", "sources");
  for (const n of numeros) {
    const [texte, url, site] = ETUDES_SOURCES[n - 1], li = el("li", "source");
    const lien = el("a", "lien-bouton source__lien", site);
    lien.href = url;
    lien.target = "_blank";
    lien.rel = "noopener";
    lien.setAttribute("aria-label", `${site} : ${texte} (nouvel onglet)`);
    lien.append(picto("externe"));
    li.append(el("span", "source__numero chiffre", `[${n}]`), el("span", "source__texte", texte), lien);
    ol.append(li);
  }
  boite.append(ol);
  return boite;
}

function contenuEtude(e) {
  const verdict = el("div", "etude-verdict");
  verdict.append(etiquette("Verdict"), el("p", "", e.verdict));
  const etudes = el("div", "etude-texte");
  etudes.append(etiquette("Ce que montrent les études"), ...e.textes.map(t => el("p", "", t)), ...e.notes.map(t => el("p", "note-bas", t)));
  const pourToi = el("div", "pour-toi");
  pourToi.append(etiquette("Pour toi"), el("p", "", e.pourToi));
  return [verdict, tableauEtude(e), etudes, pourToi, sourcesDe(e.sources, e.sources.length > 1 ? "Sources de la section" : "Source de la section")];
}

function sectionEtude(e, i) {
  const s = replie(idEtude(e.id), `${i + 1}. ${e.titre}`, PREUVES[e.niveau], () => contenuEtude(e), rendreReperes);
  s.id = e.id;
  s.classList.add("etude");
  return s;
}

function sectionSources() {
  const s = replie(idEtude("sources"), "Sources", `${ETUDES_SOURCES.length} études`, () => [sourcesDe(ETUDES_SOURCES.map((_, i) => i + 1), "Toutes les sources, dans l'ordre des renvois"), el("p", "note-bas", ETUDES_NOTE_FIN)], rendreReperes);
  s.id = "sources";
  s.classList.add("etude");
  return s;
}

function blocClassement() {
  const s = el("section", "etudes-intro surface");
  s.setAttribute("aria-labelledby", "etudes-titre");
  const h = el("h2", "etudes-intro__titre", ETUDES_INTRO.titre);
  h.id = "etudes-titre";
  const leviers = el("ol", "leviers");
  leviers.setAttribute("aria-label", "Classement des leviers, du plus au moins important");
  ETUDES_INTRO.leviers.forEach(([nom, part, mot], i) => {
    const li = el("li", "levier");
    li.append(el("span", "levier__nom", nom), jauge(part, i === 0), el("span", "levier__mot chiffre", mot));
    leviers.append(li);
  });
  const niveaux = el("ul", "niveaux");
  niveaux.setAttribute("aria-label", "Niveaux de preuve");
  for (const [mot, sens] of ETUDES_INTRO.niveaux) { const li = el("li"); li.append(pastille(mot, SIGNES_NIVEAU[mot]), el("span", "", sens)); niveaux.append(li); }
  s.append(h, el("p", "etudes-intro__chapeau", ETUDES_INTRO.chapeau), el("p", "note-bas", ETUDES_INTRO.meta), leviers, el("p", "note-bas", ETUDES_INTRO.noteClassement), niveaux);
  return s;
}

function blocRegle() {
  const s = el("section", "regle surface surface--active");
  s.id = "regle";
  s.setAttribute("aria-labelledby", "regle-titre");
  const h = el("h2", "regle__titre", REGLE_FOURCHETTE.titre);
  h.id = "regle-titre";
  const ol = el("ol", "regle__etapes");
  ol.append(...REGLE_FOURCHETTE.etapes.map(t => el("li", "", t)));
  s.append(etiquette("Ta règle"), h, el("p", "", REGLE_FOURCHETTE.texte), ol);
  return s;
}

function sommaireEtudes() {
  const nav = el("nav", "sommaire");
  nav.setAttribute("aria-label", "Sommaire des études");
  const ol = el("ol", "sommaire__liste");
  for (const [id, nom] of [["regle", "Ta règle"], ...ETUDES_SECTIONS.map(e => [e.id, e.titre]), ["sources", "Sources"]]) {
    const a = el("a", "sommaire__lien");
    a.append(el("span", "sommaire__long", nom), el("span", "sommaire__court", SOMMAIRE_COURT[id]));
    a.href = "#" + id;
    a.id = "sommaire-" + id;
    a.addEventListener("click", ev => {
      if (location.hash !== "#" + id) return;
      ev.preventDefault();
      if (id !== "regle") OUVERTS.add(idEtude(id));
      rendreReperes();
      $(id)?.scrollIntoView({ block: "start" });
    });
    const li = el("li");
    li.append(a);
    ol.append(li);
  }
  const tous = [...ETUDES_SECTIONS.map(e => idEtude(e.id)), idEtude("sources")], ouverts = tous.every(id => OUVERTS.has(id));
  const b = bouton("etudes-tout", "btn btn--contour btn--petit", ouverts ? "Tout replier" : "Tout déplier");
  b.addEventListener("click", () => { tous.forEach(id => (ouverts ? OUVERTS.delete(id) : OUVERTS.add(id))); rendreReperes(); $("etudes-tout")?.focus({ preventScroll: true }); });
  nav.append(etiquette("Sommaire"), ol, b);
  return nav;
}

function voletEtudes() {
  if (ROUTE.ancre !== UIE.ancreLue) {
    UIE.ancreLue = ROUTE.ancre;
    if (ROUTE.ancre && ROUTE.ancre !== "seances") OUVERTS.add(idEtude(ROUTE.ancre));
  }
  const lecture = el("div", "etudes-lecture" + (UI.entree ? " cascade" : ""));
  lecture.append(...cascade([blocRegle(), blocClassement(), ...ETUDES_SECTIONS.map(sectionEtude), sectionSources()]));
  const cote = el("div", "etudes-cote");
  cote.append(sommaireEtudes());
  const corps = el("div", "etudes");
  corps.append(cote, lecture);
  return corps;
}
