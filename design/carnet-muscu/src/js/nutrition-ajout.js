// Nutrition : ajout rapide d'un repas (récents d'un toucher, nom, kcal, protéines, créneau) et la convention de pesée.
const CHAMPS_AJOUT = ["ajout-nom", "ajout-kcal", "ajout-prot"];

function puceRecent(r, i) {
  const b = bouton("recent-" + i, "recent");
  b.append(el("span", "recent__nom", r.name), el("span", "recent__valeurs chiffre", `${nombre(nombreOuNull(r.kcal) || 0)} kcal · ${nombre(nombreOuNull(r.prot) || 0, 1)} g`));
  b.setAttribute("aria-label", `Préremplir : ${r.name}, ${nombre(nombreOuNull(r.kcal) || 0)} kcal`);
  b.addEventListener("click", () => {
    BROUILLONS.set("ajout-nom", r.name);
    BROUILLONS.set("ajout-kcal", enSaisie(nombreOuNull(r.kcal) || 0));
    BROUILLONS.set("ajout-prot", enSaisie(nombreOuNull(r.prot) || 0));
    UIN.statut = null;
    rendreNutrition();
    $("ajout-ajouter")?.focus({ preventScroll: true });
  });
  return b;
}

function statutNutrition() {
  const p = el("p", "statut" + (UIN.statut && UIN.statut.ok ? " statut--ok" : ""), UIN.statut ? UIN.statut.texte : "");
  p.id = "nutrition-statut";
  p.setAttribute("role", "status");
  return p;
}

async function surAjout() {
  const lu = lireRepas({ nom: valeurDe("ajout-nom"), kcal: valeurDe("ajout-kcal"), prot: valeurDe("ajout-prot"), slot: creneauChoisi() });
  if (lu.refus) { UIN.statut = { texte: lu.refus }; rendreNutrition(); return; }
  oublier(...CHAMPS_AJOUT);
  const fait = ajouterRepas(lu);
  UIN.statut = { texte: `Ajouté : ${lu.nom} · ${nombre(lu.kcal)} kcal, ${lu.slot.toLowerCase()}.`, ok: true };
  rendreNutrition();
  $("ajout-nom")?.focus({ preventScroll: true });
  await fait;
}

function sectionAjout(v) {
  const s = el("section", "ajout surface");
  s.setAttribute("aria-labelledby", "nutrition-ajout-titre");
  const pour = v.jour === v.aujourdHui ? "pour aujourd'hui" : "pour le " + dateCourte(v.jour);
  s.append(enteteSection("Ajouter un repas", "nutrition-ajout-titre", pour));
  if (v.recents.length) {
    const recents = el("div", "recents");
    recents.setAttribute("role", "group");
    recents.setAttribute("aria-labelledby", "recents-titre");
    const t = etiquette("Récents · un toucher préremplit");
    t.id = "recents-titre";
    recents.append(...v.recents.map(puceRecent));
    s.append(t, recents);
  }
  const f = el("form", "formulaire");
  f.id = "ajout-repas";
  f.noValidate = true;
  const valeurs = el("div", "formulaire__ligne");
  valeurs.append(champSaisie({ id: "ajout-kcal", libelle: "kcal", mode: "decimal", cls: "champ--nombre", indice: "0" }),
    champSaisie({ id: "ajout-prot", libelle: "Protéines (g)", mode: "decimal", cls: "champ--nombre", indice: "0" }));
  const creneau = groupeChoix("ajout-creneau", "Créneau", CRENEAUX.map(c => [c, c]), creneauChoisi(), c => { UIN.creneau = c; rendreNutrition(); });
  const ok = bouton("ajout-ajouter", "btn btn--inverse btn--large", "Ajouter le repas");
  ok.type = "submit";
  f.append(champSaisie({ id: "ajout-nom", libelle: "Repas", indice: "Poulet, riz, haricots verts", large: true }), valeurs, creneau, ok, statutNutrition());
  f.addEventListener("submit", e => { e.preventDefault(); surAjout(); });
  const convention = el("p", "convention");
  convention.append(el("i", "signe signe--losange"), document.createTextNode("Poids des aliments : toujours pesés crus."));
  convention.firstChild.setAttribute("aria-hidden", "true");
  s.append(f, convention, el("p", "note-bas", "Envoie tes repas à Claude (photo, vocal) : il les ajoute ici."));
  return s;
}
