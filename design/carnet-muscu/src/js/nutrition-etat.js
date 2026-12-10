// Nutrition : état d'interface et gestes d'écriture (sans DOM). Formes écrites : `meals` et `stock` du cahier § 3,
// rien de plus ; une modification garde les champs qu'un autre auteur aurait posés sur le document.
const UIN = {
  jour: null, edition: null, creneauEdition: null, produit: null, editionProduit: null, catProduit: null, creneau: null, moisVus: 0,
  statut: null, statutStock: null,
};
const HEURE_PARIS = new Intl.DateTimeFormat("fr-FR", { timeZone: FUSEAU, hour: "numeric", minute: "numeric", hourCycle: "h23" });
const DUREE_ANNULER_NUTRITION_MS = 6000;

const jourNutrition = () => UIN.jour || aujourdHui();
const contexteNutrition = () => ({ aujourdHui: aujourdHui(), logs: D.logs, plan: D.plan, S: D.S });
const sansId = doc => { const { id, ...reste } = doc || {}; return reste; };
function creneauParDefaut() {
  const parts = Object.fromEntries(HEURE_PARIS.formatToParts(new Date(maintenant())).map(p => [p.type, +p.value]));
  return creneauDeLHeure(heureDecimale(parts.hour || 0, parts.minute || 0));
}
const creneauChoisi = () => UIN.creneau || creneauParDefaut();

/** Lit nom, kcal, protéines et créneau saisis ; rend un refus lisible ou les valeurs propres. */
function lireRepas(v) {
  const nom = String(v.nom || "").trim(), kcal = nombreSaisi(v.kcal), prot = v.prot === "" || v.prot == null ? 0 : nombreSaisi(v.prot);
  if (!nom) return { refus: "Donne un nom au repas." };
  if (kcal == null || kcal < 0) return { refus: "Note les kcal du repas (un nombre)." };
  if (prot == null || prot < 0) return { refus: "Les protéines s'écrivent en grammes (un nombre)." };
  if (!CRENEAUX.includes(v.slot)) return { refus: "Choisis un créneau." };
  return { nom, kcal, prot, slot: v.slot };
}

function ajouterRepas(r) {
  const ts = maintenant();
  return ecrireDoc("meals", "m" + ts, { date: jourNutrition(), name: r.nom, kcal: r.kcal, prot: r.prot, slot: r.slot, ts });
}
function modifierRepas(id, r) {
  const ancien = D.meals.find(m => m.id === id);
  if (!ancien) return Promise.resolve(false);
  return ecrireDoc("meals", id, { ...sansId(ancien), name: r.nom, kcal: r.kcal, prot: r.prot, slot: r.slot });
}
/** Supprime puis rend de quoi l'annuler (le même document, réécrit tel quel). */
function supprimerRepas(id) {
  const doc = D.meals.find(m => m.id === id);
  if (!doc) return null;
  const garde = copie(sansId(doc));
  supprimerDoc("meals", id);
  return () => ecrireDoc("meals", id, garde);
}
async function copierHier() {
  const jour = jourNutrition(), copies = copiesDeVeille(D.meals, decaler(jour, -1), jour, maintenant());
  for (const c of copies) await ecrireDoc("meals", c.id, c.data);
  return copies.length;
}

function lireProduit(v) {
  const nom = String(v.nom || "").trim(), kcal = nombreSaisi(v.kcal), prot = nombreSaisi(v.prot);
  if (!nom) return { refus: "Donne un nom au produit." };
  if (String(v.kcal || "").trim() && (kcal == null || kcal < 0)) return { refus: "Les kcal pour 100 g s'écrivent en nombre." };
  if (String(v.prot || "").trim() && (prot == null || prot < 0)) return { refus: "Les protéines pour 100 g s'écrivent en nombre." };
  return { nom, qty: String(v.qty || "").trim(), cat: CATEGORIES.includes(v.cat) ? v.cat : CATEGORIE_DEFAUT, kcal, prot };
}
function docProduit(base, p) {
  const d = { ...base, name: p.nom, qty: p.qty, cat: p.cat };
  if (p.kcal != null) d.kcal = p.kcal; else delete d.kcal;
  if (p.prot != null) d.prot = p.prot; else delete d.prot;
  return d;
}
const ajouterProduit = p => ecrireDoc("stock", "s" + maintenant(), docProduit({}, p));
function modifierProduit(id, p) {
  const ancien = D.stock.find(s => s.id === id);
  return ancien ? ecrireDoc("stock", id, docProduit(sansId(ancien), p)) : Promise.resolve(false);
}
function retirerProduit(id) {
  const doc = D.stock.find(s => s.id === id);
  if (!doc) return null;
  const garde = copie(sansId(doc));
  supprimerDoc("stock", id);
  return () => ecrireDoc("stock", id, garde);
}
/** « En faire un repas » : grammes (ou unités) du produit → un repas du jour affiché. */
function repasDuProduit(id, quantite, slot) {
  const produit = D.stock.find(s => s.id === id), ts = maintenant();
  const r = produit && repasDepuisStock(produit, quantite, { jour: jourNutrition(), slot, ts });
  if (!r) return null;
  ecrireDoc("meals", "m" + ts, r);
  return r;
}

/** Vue pure du jour affiché : ce que le rendu montre. */
function vueNutrition() {
  const jour = jourNutrition(), ctx = contexteNutrition(), objectif = objectifDuJour(D.S, jour, ctx), mange = totauxJour(D.meals, jour);
  const veille = decaler(jour, -1);
  return {
    jour, aujourdHui: ctx.aujourdHui, objectif, mange, reste: Math.round(objectif.kcal - mange.kcal), resteProt: objectif.prot - mange.prot,
    creneaux: parCreneau(D.meals, jour), recents: repasRecents(D.meals), copiable: !mange.n && totauxJour(D.meals, veille).n > 0,
    seance: nomSeanceDuJour(jour, ctx), sept: joursSuivis(D.meals, JOURS_SEMAINE, ctx),
  };
}
function nomSeanceDuJour(jour, ctx) {
  const l = Object.values(ctx.logs || {}).find(x => x && x.date === jour), liste = actifs().liste;
  if (l) return nomProgramme(l.session, liste);
  const prevu = jour >= ctx.aujourdHui && ctx.plan.days ? ctx.plan.days[jourSemaine(jour)] : "";
  return prevu ? nomProgramme(prevu, liste) + " (prévue)" : "";
}
