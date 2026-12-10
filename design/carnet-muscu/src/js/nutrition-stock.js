// Nutrition : le stock, replié. Recherche par nom, catégories d'origine, édition en place, « en faire un repas », retrait annulable.
const CHAMPS_PRODUIT = ["produit-nom", "produit-qty", "produit-kcal", "produit-prot"];

function valeursProduit(p) {
  const kcal = nombreOuNull(p.kcal), prot = nombreOuNull(p.prot);
  if (kcal == null && prot == null) return "valeurs non notées";
  const par = p.unit ? "/ " + p.unit : "/ 100 g";
  return [kcal != null ? `${nombre(kcal)} kcal` : null, prot != null ? `${nombre(prot, 1)} g prot.` : null].filter(Boolean).join(" · ") + " " + par;
}

function formProduit(p) {
  const nouveau = !p, f = el("form", "edition surface");
  f.id = "produit-form";
  f.noValidate = true;
  f.setAttribute("aria-label", nouveau ? "Nouveau produit" : `Modifier ${p.name}`);
  if (UIN.catProduit == null) UIN.catProduit = (p && p.cat) || CATEGORIE_DEFAUT;
  const ligne = el("div", "formulaire__ligne");
  ligne.append(champSaisie({ id: "produit-kcal", libelle: "kcal pour 100 g", valeur: p ? enSaisie(p.kcal) : "", mode: "decimal", cls: "champ--nombre", indice: "facultatif" }),
    champSaisie({ id: "produit-prot", libelle: "Protéines pour 100 g", valeur: p ? enSaisie(p.prot) : "", mode: "decimal", cls: "champ--nombre", indice: "facultatif" }));
  const cat = groupeChoix("produit-cat", "Catégorie", CATEGORIES.map(c => [c, c]), UIN.catProduit, c => { UIN.catProduit = c; rendreNutrition(); });
  const actions = el("div", "formulaire__actions");
  const ok = bouton("produit-enregistrer", "btn btn--allume", nouveau ? "Ajouter au stock" : "Enregistrer");
  ok.type = "submit";
  const non = bouton("produit-abandonner", "btn btn--contour", "Abandonner");
  non.addEventListener("click", () => { fermerProduit(); rendreNutrition(); });
  actions.append(ok, non);
  f.append(champSaisie({ id: "produit-nom", libelle: "Produit", valeur: p ? p.name : "", large: true }),
    champSaisie({ id: "produit-qty", libelle: "Quantité en stock", valeur: p ? p.qty : "", indice: "1 kg, 6 œufs…" }), ligne, cat, actions);
  f.addEventListener("submit", async e => {
    e.preventDefault();
    const lu = lireProduit({ nom: valeurDe("produit-nom"), qty: valeurDe("produit-qty"), kcal: valeurDe("produit-kcal"), prot: valeurDe("produit-prot"), cat: UIN.catProduit });
    if (lu.refus) { UIN.statutStock = lu.refus; rendreNutrition(); return; }
    fermerProduit();
    if (nouveau) await ajouterProduit(lu); else await modifierProduit(p.id, lu);
    UIN.statutStock = nouveau ? `${lu.nom} ajouté au stock.` : `${lu.nom} modifié.`;
    rendreNutrition();
  });
  return f;
}
function fermerProduit() { UIN.editionProduit = null; UIN.catProduit = null; oublier(...CHAMPS_PRODUIT); }

function panneauRepasProduit(p) {
  const f = el("form", "edition surface");
  f.id = "produit-repas";
  f.noValidate = true;
  f.setAttribute("aria-label", `${p.name} : en faire un repas`);
  const apercu = el("p", "apercu chiffre");
  apercu.id = "produit-apercu";
  apercu.setAttribute("aria-live", "polite");
  const majApercu = () => { const m = macrosPour(p, valeurDe("produit-quantite")); apercu.textContent = m ? `= ${nombre(m.kcal)} kcal · ${nombre(m.prot, 1)} g de protéines` : "Note la quantité pour voir les kcal."; };
  const q = champSaisie({ id: "produit-quantite", libelle: p.unit ? `Quantité (${p.unit})` : "Grammes, pesés crus", mode: "decimal", cls: "champ--nombre" });
  q.querySelector("input").addEventListener("input", e => { BROUILLONS.set(e.target.id, e.target.value); majApercu(); });
  const creneau = groupeChoix("produit-creneau", "Créneau", CRENEAUX.map(c => [c, c]), creneauChoisi(), c => { UIN.creneau = c; rendreNutrition(); });
  const actions = el("div", "formulaire__actions");
  const ok = bouton("produit-ajouter", "btn btn--allume", "Ajouter au jour");
  ok.type = "submit";
  const non = bouton("produit-fermer", "btn btn--contour", "Fermer");
  non.addEventListener("click", () => { UIN.produit = null; oublier("produit-quantite"); rendreNutrition(); });
  actions.append(ok, non);
  f.append(q, apercu, creneau, actions);
  majApercu();
  f.addEventListener("submit", e => {
    e.preventDefault();
    const r = repasDuProduit(p.id, valeurDe("produit-quantite"), creneauChoisi());
    if (!r) { UIN.statutStock = "Note une quantité (un nombre) pour en faire un repas."; rendreNutrition(); return; }
    UIN.produit = null;
    oublier("produit-quantite");
    UIN.statut = { texte: `Ajouté : ${r.name} · ${nombre(r.kcal)} kcal.`, ok: true };
    UIN.statutStock = null;
    rendreNutrition();
  });
  return f;
}

function ligneProduit(p) {
  if (UIN.editionProduit === p.id) return formProduit(p);
  const l = el("div", "produit");
  const texte = el("div", "produit__texte");
  texte.append(el("span", "produit__nom", p.name), el("span", "produit__qty", String(p.qty || "")), el("span", "produit__valeurs chiffre", valeursProduit(p)));
  const actions = el("div", "produit__actions");
  if (nombreOuNull(p.kcal) != null) {
    const repas = bouton("produit-repas-" + p.id, "btn btn--contour btn--petit", "En faire un repas");
    repas.setAttribute("aria-expanded", String(UIN.produit === p.id));
    repas.addEventListener("click", () => { UIN.produit = UIN.produit === p.id ? null : p.id; rendreNutrition(); $("produit-quantite")?.focus(); });
    actions.append(repas);
  }
  actions.append(
    actionPicto("modifier-produit-" + p.id, "modifier", `Modifier ${p.name}`, () => { fermerProduit(); UIN.editionProduit = p.id; rendreNutrition(); $("produit-nom")?.focus(); }),
    actionPicto("retirer-produit-" + p.id, "supprimer", `Retirer ${p.name} du stock`, () => {
      const annuler = retirerProduit(p.id);
      rendreNutrition();
      if (annuler) annoncer(`${p.name} retiré du stock.`, async () => { await annuler(); rendreNutrition(); }, DUREE_ANNULER_NUTRITION_MS, "Produit rétabli.");
    }),
  );
  l.append(texte, actions);
  return UIN.produit === p.id ? [l, panneauRepasProduit(p)] : l;
}

function contenuStock() {
  const recherche = champSaisie({ id: "stock-recherche", libelle: "Chercher un produit", type: "search", indice: "riz, skyr…" });
  recherche.querySelector("input").addEventListener("input", e => { BROUILLONS.set(e.target.id, e.target.value); rendreNutrition(); });
  const ajouter = bouton("stock-ajouter", "btn btn--contour", "Ajouter un produit");
  ajouter.addEventListener("click", () => { fermerProduit(); UIN.editionProduit = "nouveau"; rendreNutrition(); $("produit-nom")?.focus(); });
  const outils = el("div", "stock__outils");
  outils.append(recherche, ajouter);
  const statut = el("p", "statut statut--ok", UIN.statutStock || "");
  statut.id = "stock-statut";
  statut.setAttribute("role", "status");
  const noeuds = [outils, statut, UIN.editionProduit === "nouveau" ? formProduit(null) : null];
  const groupes = stockParCategorie(D.stock, valeurDe("stock-recherche"));
  if (!D.stock.length) noeuds.push(el("p", "vide vide--compact", "Le stock est vide. Ajoute ce que tu as dans tes placards, ou demande à Claude de le remplir."));
  else if (!groupes.length) noeuds.push(el("p", "vide vide--compact", "Aucun produit ne porte ce nom. Vide la recherche pour tout revoir."));
  for (const g of groupes) {
    const bloc = el("div", "stock__categorie");
    bloc.append(etiquette(`${g.cat} · ${g.produits.length}`), ...g.produits.flatMap(p => [ligneProduit(p)].flat()));
    noeuds.push(bloc);
  }
  return noeuds;
}

function sectionStock() {
  const n = D.stock.length;
  return replie("nutrition-stock", "Stock", n ? pluriel(n, "produit", "produits") : "vide", contenuStock, rendreNutrition);
}
