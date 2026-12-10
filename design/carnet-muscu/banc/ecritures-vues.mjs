// Gestes d'écriture des vues Nutrition, Suivi et Réglages, comparés au cahier § 3 (meals, stock, weights, settings, plan).
// Appelé par banc/ecritures.mjs, qui fournit ouvrir(), geste() et le navigateur ; --rouge y ajoute un champ hors contrat.
import assert from "node:assert/strict";

const CRENEAUX = ["Petit-déj", "Midi", "Collation", "Soir"];
const CATEGORIES = ["Protéines", "Féculents", "Fruits & légumes", "Produits laitiers", "Épicerie", "Snacks & boissons"];
const CHAMPS_STOCK = ["name", "qty", "cat", "kcal", "prot", "unit"];
const CHAMPS_REGLAGES = ["kcal", "prot", "bonus", "sessions", "weight", "height", "age", "arm"];
const JOUR = /^\d{4}-\d{2}-\d{2}$/;

function contratRepas(d) {
  assert.deepEqual(Object.keys(d).sort(), ["date", "kcal", "name", "prot", "slot", "ts"], `repas hors contrat : ${JSON.stringify(d)}`);
  assert.match(d.date, JOUR);
  assert.ok(typeof d.name === "string" && d.name.length, "nom du repas");
  assert.ok(Number.isFinite(d.kcal) && Number.isFinite(d.prot) && Number.isFinite(d.ts), `kcal, prot, ts en nombres : ${JSON.stringify(d)}`);
  assert.ok(CRENEAUX.includes(d.slot), `créneau inconnu : ${d.slot}`);
}
function contratStock(d) {
  for (const k of Object.keys(d)) assert.ok(CHAMPS_STOCK.includes(k), `champ hors contrat dans stock : ${k}`);
  assert.ok(typeof d.name === "string" && d.name.length && typeof d.qty === "string");
  if ("cat" in d) assert.ok(CATEGORIES.includes(d.cat), `catégorie inconnue : ${d.cat}`);
  for (const k of ["kcal", "prot"]) if (k in d) assert.ok(Number.isFinite(d[k]), `${k} en nombre`);
}
function contratReglages(d) {
  for (const k of Object.keys(d)) assert.ok(CHAMPS_REGLAGES.includes(k), `champ hors contrat dans settings : ${k}`);
  for (const k of CHAMPS_REGLAGES) assert.ok(d[k] === null || Number.isFinite(d[k]), `${k} : nombre ou null`);
}
function contratPesee(chemin, d) {
  assert.deepEqual(Object.keys(d).sort(), ["date", "kg", "ts"], `pesée hors contrat : ${JSON.stringify(d)}`);
  assert.equal(chemin, "weights/w" + d.date);
  assert.ok(Number.isFinite(d.kg) && Number.isFinite(d.ts));
}
function seule(liste, op, motif) {
  assert.equal(liste.length, 1, `une seule écriture attendue, ${liste.length} reçues : ${JSON.stringify(liste).slice(0, 300)}`);
  assert.equal(liste[0].op, op);
  assert.match(liste[0].chemin, motif);
  return liste[0];
}
const aller = (p, ancre) => p.evaluate(a => { location.hash = a; }, ancre).then(() => p.waitForTimeout(300));
const base = (p, chemin) => p.evaluate(c => { const [col, id] = c.split("/"); return JSON.parse(JSON.stringify(window.__banc.base[col][id])); }, chemin);

async function gestesNutrition(p, geste) {
  const c = id => p.click("#" + id);
  await aller(p, "#nutrition");
  await geste(p, "ajout refusé sans kcal : rien n'est écrit", async () => { await p.fill("#ajout-nom", "Pomme"); await c("ajout-ajouter"); }, l => assert.equal(l.length, 0));
  assert.match(await p.textContent("#nutrition-statut"), /kcal/);
  await geste(p, "ajouter un repas (nom, kcal décimales, protéines, créneau)", async () => {
    await p.fill("#ajout-nom", "Riz, poulet"); await p.fill("#ajout-kcal", "650,5"); await p.fill("#ajout-prot", "48"); await c("ajout-creneau-midi"); await c("ajout-ajouter");
  }, l => { const e = seule(l, "set", /^meals\/m\d+$/); contratRepas(e.data); assert.deepEqual([e.data.kcal, e.data.slot, e.data.date, e.data.name], [650.5, "Midi", "2026-12-10", "Riz, poulet"]); });
  await geste(p, "ajouter depuis les récents", async () => { await c("recent-0"); await c("ajout-ajouter"); }, l => { contratRepas(seule(l, "set", /^meals\/m\d+$/).data); });
  const m1 = await base(p, "meals/m1");
  await geste(p, "modifier un repas en place", async () => { await c("modifier-repas-m1"); await p.fill("#edition-kcal", "900"); await c("edition-enregistrer"); }, l => {
    const e = seule(l, "set", /^meals\/m1$/); contratRepas(e.data); assert.deepEqual(e.data, { ...m1, kcal: 900 });
  });
  const m2 = await base(p, "meals/m2");
  await geste(p, "supprimer un repas", () => c("supprimer-repas-m2"), l => { seule(l, "delete", /^meals\/m2$/); });
  await geste(p, "annuler la suppression du repas", () => c("annonce-annuler"), l => { assert.deepEqual(seule(l, "set", /^meals\/m2$/).data, m2); });
  await c("nutrition-stock-bascule");
  await geste(p, "ajouter un produit au stock (sans protéines)", async () => {
    await c("stock-ajouter"); await p.fill("#produit-nom", "Lentilles corail"); await p.fill("#produit-qty", "500 g"); await p.fill("#produit-kcal", "358"); await c("produit-cat-feculents"); await c("produit-enregistrer");
  }, l => { const d = seule(l, "set", /^stock\/s\d+$/).data; contratStock(d); assert.deepEqual(d, { name: "Lentilles corail", qty: "500 g", cat: "Féculents", kcal: 358 }); });
  await geste(p, "modifier un produit : son unité est gardée", async () => { await c("modifier-produit-s5"); await p.fill("#produit-qty", "10"); await c("produit-enregistrer"); }, l => {
    const d = seule(l, "set", /^stock\/s5$/).data; contratStock(d); assert.equal(d.unit, "œuf"); assert.equal(d.qty, "10");
  });
  const s1 = await base(p, "stock/s1");
  await geste(p, "retirer un produit", () => c("retirer-produit-s1"), l => { seule(l, "delete", /^stock\/s1$/); });
  await geste(p, "annuler le retrait", () => c("annonce-annuler"), l => { assert.deepEqual(seule(l, "set", /^stock\/s1$/).data, s1); });
  await geste(p, "en faire un repas (grammes → kcal, protéines)", async () => { await c("produit-repas-s2"); await p.fill("#produit-quantite", "80"); await c("produit-ajouter"); }, l => {
    const d = seule(l, "set", /^meals\/m\d+$/).data; contratRepas(d); assert.deepEqual([d.name, d.kcal, d.prot], ["Flocons d'avoine · 80 g", 298, 10.8]);
  });
}

async function gestesSuiviReglages(p, geste) {
  const c = id => p.click("#" + id);
  await aller(p, "#suivi");
  await geste(p, "pesée du matin", async () => { await p.fill("#pesee-kg", "64,7"); await c("pesee-enregistrer"); }, l => {
    const e = seule(l, "set", /^weights\/w2026-12-10$/); contratPesee(e.chemin, e.data); assert.equal(e.data.kg, 64.7);
  });
  await geste(p, "corriger la pesée : même document", async () => { await p.fill("#pesee-kg", "64,6"); await c("pesee-enregistrer"); }, l => { contratPesee(seule(l, "set", /^weights\/w2026-12-10$/).chemin, l[0].data); });
  const id = "2026-12-05_dospecs", avant = await base(p, "logs/" + id);
  await geste(p, "supprimer une séance depuis l'historique", async () => { await c("suivi-historique-bascule"); await c("suivi-seance-" + id); await c("suivi-supprimer-" + id); }, l => { seule(l, "delete", /^logs\/2026-12-05_dospecs$/); });
  await geste(p, "annuler : la séance revient telle quelle", () => c("annonce-annuler"), l => { assert.deepEqual(seule(l, "set", /^logs\/2026-12-05_dospecs$/).data, avant); });
  await aller(p, "#reglages");
  await geste(p, "enregistrer les réglages (champ vidé = null)", async () => { await p.fill("#reglage-kcal", "2800"); await p.fill("#reglage-arm", ""); await c("reglages-enregistrer"); }, l => {
    const d = seule(l, "set", /^settings\/main$/).data; contratReglages(d); assert.deepEqual([d.kcal, d.arm, d.weight], [2800, null, 64]);
  });
  await geste(p, "planning de la semaine depuis les réglages", () => c("reglages-plan-3-jambes"), l => {
    assert.deepEqual(seule(l, "set", /^plan\/main$/).data, { days: { 1: "jambes", 3: "jambes", 4: "bras", 6: "dospecs" } });
  });
  await p.evaluate(() => Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText: async t => { window.__copie = t; } } }));
  await geste(p, "copier l'export : presse-papiers, aucune écriture", () => c("reglages-copier"), l => assert.equal(l.length, 0));
  const copie = JSON.parse(await p.evaluate(() => window.__copie));
  for (const k of ["logs", "plan", "meals", "stock", "settings", "weights", "programmes"]) assert.ok(k in copie, `export sans ${k}`);
  assert.match(await p.textContent("#reglages-export-statut"), /Export copié/);
  await p.evaluate(() => Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText: async () => { throw new Error("NotAllowedError"); } } }));
  await geste(p, "copie refusée : message, rien d'écrit", () => c("reglages-copier"), l => assert.equal(l.length, 0));
  assert.match(await p.textContent("#reglages-export-statut"), /refusée/);
}

export async function jouerVues(ouvrir, geste) {
  await gestesNutrition(await ouvrir("normal"), geste);
  await gestesSuiviReglages(await ouvrir("normal"), geste);
  const l = await ouvrir("lendemain");
  await aller(l, "#nutrition");
  await geste(l, "copier hier (jour vide, veille remplie)", () => l.click("#nutrition-copier-hier"), e => {
    assert.equal(e.length, 3, "les trois repas de la veille");
    for (const x of e) { assert.equal(x.op, "set"); assert.match(x.chemin, /^meals\/m\d+$/); contratRepas(x.data); assert.equal(x.data.date, "2026-12-11"); }
  });
  const h = await ouvrir("sans-base");
  await aller(h, "#nutrition");
  await geste(h, "sans base : le repas reste dans le cache", async () => { await h.fill("#ajout-nom", "Skyr"); await h.fill("#ajout-kcal", "120"); await h.click("#ajout-ajouter"); }, e => assert.equal(e.length, 0));
  const cache = await h.evaluate(() => JSON.parse(localStorage.getItem("carnet-muscu-v1")));
  const skyr = cache.meals.filter(m => m.name === "Skyr");
  assert.equal(skyr.length, 1);
  const { id, ...data } = skyr[0];
  assert.match(id, /^m\d+$/);
  contratRepas(data);
  console.log("ok  cache hors ligne : repas gardé");
}
