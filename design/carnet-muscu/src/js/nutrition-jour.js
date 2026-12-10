// Nutrition, premier étage : ce qu'il reste à manger (le chiffre de l'écran), son calcul déplié, les repas du jour par créneau.
const MEMO_NUTRITION = { reste: 0 };

function lignesCalcul(v) {
  const o = v.objectif, lignes = [["Objectif de base (réglages)", `${nombre(o.base)} kcal`]];
  if (o.seance) lignes.push([`Bonus jour de séance${v.seance ? " · " + v.seance : ""}`, `${nombre(o.bonus)} kcal`, "+"]);
  lignes.push(["Objectif du jour", `${nombre(o.kcal)} kcal`, "="], ["Mangé", `${nombre(Math.round(v.mange.kcal))} kcal`, "−"]);
  lignes.push([v.reste >= 0 ? "Reste" : "Dépassé de", `${nombre(Math.abs(v.reste))} kcal`, "="]);
  lignes.push(["Protéines : cible − mangé", `${nombre(o.prot)} − ${nombre(v.mange.prot, 1)} = ${nombre(Math.max(0, v.resteProt), 1)} g`]);
  return lignes;
}

function blocTotal(v) {
  const s = el("section", "total surface surface--active");
  s.setAttribute("aria-labelledby", "nutrition-total-titre");
  s.dataset.lueur = "";
  const autreJour = v.jour !== v.aujourdHui;
  const titre = etiquette(v.reste >= 0 ? (autreJour ? "Restait ce jour-là" : "Reste à manger aujourd'hui") : "Objectif dépassé de");
  titre.id = "nutrition-total-titre";
  const grand = el("p", "chiffre-principal total__chiffre");
  const n = el("span", "chiffre-principal__valeur");
  n.id = "nutrition-reste";
  n.dataset.valeur = String(MEMO_NUTRITION.reste);
  MEMO_NUTRITION.reste = Math.abs(v.reste);
  rouler(n, Math.abs(v.reste), x => nombre(Math.round(x)));
  grand.append(n, el("span", "unite", "kcal"));
  const prot = el("div", "total__prot");
  const atteinte = v.resteProt <= 0;
  prot.append(el("span", "total__prot-nom", "Protéines"), jauge(v.objectif.prot ? v.mange.prot / v.objectif.prot : 0, atteinte),
    el("span", "total__prot-valeur chiffre", `${nombre(v.mange.prot, 1)} / ${nombre(v.objectif.prot)} g`));
  const verdict = el("p", "total__verdict", verdictTexte(v));
  const seance = v.objectif.seance ? el("p", "total__seance", `Jour de séance · ${v.seance}${v.objectif.bonus ? ` : +${nombre(v.objectif.bonus)} kcal dans l'objectif` : ""}`) : null;
  const source = "Bonus compté si une séance est notée ce jour-là, ou prévue au planning pour aujourd'hui ou plus tard. Cibles : Réglages.";
  s.append(...[titre, grand, prot, verdict, seance, calculDeplie("nutrition-calcul", lignesCalcul(v), source, rendreNutrition)].filter(Boolean));
  return s;
}

function verdictTexte(v) {
  if (!v.mange.n) return v.jour === v.aujourdHui ? "Rien de noté pour l'instant : la journée commence." : "Rien de noté ce jour-là.";
  const prot = v.resteProt > 0 ? `encore ${nombre(Math.ceil(v.resteProt))} g de protéines` : "protéines validées";
  return v.reste >= 0 ? `${pluriel(v.mange.n, "repas noté", "repas notés")}, ${prot}.` : `Au-dessus de l'objectif, ${prot}.`;
}

function videRepas(v) {
  const vide = el("div", "vide vide--compact");
  const quand = v.jour === v.aujourdHui ? "aujourd'hui" : "ce jour-là";
  vide.append(el("p", "", v.copiable ? `Aucun repas noté ${quand}. Copie la journée de la veille, ou ajoute un repas.` : `Aucun repas noté ${quand}. Ajoute le premier avec « Ajouter un repas ».`));
  if (v.copiable) {
    const b = bouton("nutrition-copier-hier", "btn btn--contour", "Copier hier");
    b.addEventListener("click", async () => {
      const n = await copierHier();
      UIN.statut = { texte: `${pluriel(n, "repas copié", "repas copiés")} depuis la veille.`, ok: true };
      rendreNutrition();
    });
    vide.append(b);
  }
  return vide;
}

function actionPicto(id, nom, libelle, action) {
  const b = bouton(id, "btn-picto");
  b.setAttribute("aria-label", libelle);
  b.append(picto(nom));
  b.addEventListener("click", action);
  return b;
}

function ligneRepas(r) {
  if (UIN.edition === r.id) return formEdition(r);
  const l = el("div", "repas-ligne");
  const valeurs = el("span", "repas-ligne__valeurs chiffre", `${nombre(nombreOuNull(r.kcal) || 0)} kcal · ${nombre(nombreOuNull(r.prot) || 0, 1)} g`);
  const actions = el("div", "repas-ligne__actions");
  actions.append(
    actionPicto("modifier-repas-" + r.id, "modifier", `Modifier ${r.name}`, () => { UIN.edition = r.id; UIN.creneauEdition = r.slot; rendreNutrition(); $("edition-nom")?.focus(); }),
    actionPicto("supprimer-repas-" + r.id, "supprimer", `Supprimer ${r.name}`, () => {
      const annuler = supprimerRepas(r.id);
      rendreNutrition();
      if (annuler) annoncer("Repas supprimé.", async () => { await annuler(); rendreNutrition(); }, DUREE_ANNULER_NUTRITION_MS, "Repas rétabli.");
    }),
  );
  l.append(el("span", "repas-ligne__nom", String(r.name || "Sans nom")), valeurs, actions);
  return l;
}

function formEdition(r) {
  const f = el("form", "edition surface");
  f.id = "edition-repas";
  f.setAttribute("aria-label", `Modifier ${r.name}`);
  const valeurs = el("div", "formulaire__ligne");
  valeurs.append(champSaisie({ id: "edition-kcal", libelle: "kcal", valeur: enSaisie(r.kcal), mode: "decimal", cls: "champ--nombre" }),
    champSaisie({ id: "edition-prot", libelle: "Protéines (g)", valeur: enSaisie(r.prot), mode: "decimal", cls: "champ--nombre" }));
  const creneau = groupeChoix("edition-creneau", "Créneau", CRENEAUX.map(c => [c, c]), UIN.creneauEdition, c => { UIN.creneauEdition = c; rendreNutrition(); });
  const actions = el("div", "formulaire__actions");
  const ok = bouton("edition-enregistrer", "btn btn--allume", "Enregistrer");
  ok.type = "submit";
  const non = bouton("edition-abandonner", "btn btn--contour", "Abandonner");
  non.addEventListener("click", () => { fermerEdition(); rendreNutrition(); });
  actions.append(ok, non);
  f.append(champSaisie({ id: "edition-nom", libelle: "Repas", valeur: r.name, large: true }), valeurs, creneau, actions);
  f.addEventListener("submit", async e => {
    e.preventDefault();
    const lu = lireRepas({ nom: valeurDe("edition-nom"), kcal: valeurDe("edition-kcal"), prot: valeurDe("edition-prot"), slot: UIN.creneauEdition });
    if (lu.refus) { UIN.statut = { texte: lu.refus }; rendreNutrition(); return; }
    fermerEdition();
    await modifierRepas(r.id, lu);
    UIN.statut = { texte: "Repas modifié.", ok: true };
    rendreNutrition();
    $("modifier-repas-" + r.id)?.focus({ preventScroll: true });
  });
  return f;
}
function fermerEdition() { UIN.edition = null; oublier("edition-nom", "edition-kcal", "edition-prot"); }

function sectionRepas(v) {
  const s = el("section", "repas");
  s.setAttribute("aria-labelledby", "nutrition-repas-titre");
  const resume = v.mange.n ? `${pluriel(v.mange.n, "repas", "repas")} · ${nombre(Math.round(v.mange.kcal))} kcal` : "";
  s.append(enteteSection("Repas du jour", "nutrition-repas-titre", resume));
  if (!v.mange.n) { s.append(videRepas(v)); return s; }
  for (const g of v.creneaux) {
    if (!g.repas.length) continue;
    const groupe = el("div", "creneau");
    const tete = el("div", "creneau__tete");
    tete.append(etiquette(g.slot), el("span", "creneau__total chiffre", `${nombre(Math.round(g.kcal))} kcal`));
    groupe.append(tete, ...g.repas.map(ligneRepas));
    s.append(groupe);
  }
  return s;
}
