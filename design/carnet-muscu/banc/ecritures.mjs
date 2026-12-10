// Contrat d'écriture : chaque geste de la séance, de la nutrition, du suivi et des réglages, joué dans un vrai navigateur
// sur le banc, doit écrire exactement la forme du cahier § 3 (logs, plan, meals, stock, weights, settings). Code 1 au premier écart.
// Usage : node banc/ecritures.mjs [--rouge] [--vues]   (--rouge : la base reçoit un champ en trop, le contrôle doit échouer ;
// --vues : seulement les gestes des vues Nutrition, Suivi et Réglages)
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { homedir } from "node:os";
import assert from "node:assert/strict";
import { jouerVues } from "./ecritures-vues.mjs";

const ICI = dirname(fileURLToPath(import.meta.url));
const require = createRequire(join(homedir(), ".nvm/versions/node/v22.19.0/lib/node_modules/@playwright/cli/node_modules/"));
const { chromium } = require("playwright-core");
const ATTENTE_MS = 1100;
const ROUGE = process.argv.includes("--rouge");
const ROUGES = [];
const ID = "2026-12-10_bras";
const CHAMPS_LOG = ["date", "session", "start", "end", "done", "sets", "notes", "swap"];
const PROGRAMMES = ["dospecs", "jambes", "bras"];

function contratLog(d, termine) {
  for (const k of Object.keys(d)) assert.ok(CHAMPS_LOG.includes(k), `champ hors contrat dans logs : ${k}`);
  assert.match(d.date, /^\d{4}-\d{2}-\d{2}$/);
  assert.ok(PROGRAMMES.includes(d.session), `session inconnue : ${d.session}`);
  assert.equal(typeof d.start, "number");
  assert.equal(typeof d.notes, "string");
  for (const [ex, a] of Object.entries(d.sets)) {
    assert.ok(Array.isArray(a), `sets.${ex} n'est pas une liste`);
    for (const s of a) {
      const cles = Object.keys(s).sort().join(",");
      assert.ok(cles === "done" || cles === "done,kg,reps", `série hors contrat dans ${ex} : ${JSON.stringify(s)}`);
      if (s.kg !== undefined) assert.ok(typeof s.kg === "number" && typeof s.reps === "number", `kg et reps en nombres : ${JSON.stringify(s)}`);
    }
  }
  for (const v of Object.values(d.swap)) assert.equal(typeof v, "boolean");
  if (termine) { assert.equal(d.done, true); assert.equal(typeof d.end, "number"); } else assert.ok(!("done" in d) && !("end" in d), "end/done écrits avant la fin");
}

const navigateur = await chromium.launch();
const erreurs = [];
async function ouvrir(nom) {
  const page = await navigateur.newPage({ viewport: { width: 400, height: 860 }, hasTouch: true, isMobile: true });
  page.on("pageerror", e => erreurs.push(e.message));
  await page.goto(pathToFileURL(join(ICI, "sortie", nom + ".html")).href);
  await page.waitForTimeout(ATTENTE_MS);
  if (ROUGE) await page.evaluate(() => { const e = window.__banc.ecritures, p = e.push.bind(e); e.push = x => p({ ...x, data: x.data && { ...x.data, extra: 1 } }); });
  return page;
}
const vider = page => page.evaluate(() => window.__banc ? window.__banc.ecritures.splice(0) : []);
async function geste(page, nom, action, verifier) {
  await vider(page);
  await action();
  await page.waitForTimeout(ATTENTE_MS);
  const ecrites = await vider(page);
  if (!ROUGE) { verifier(ecrites); console.log("ok  " + nom); return; }
  try { verifier(ecrites); console.log("ok    " + nom + " (ne dépend pas de la forme écrite)"); } catch (e) { ROUGES.push(nom); console.log("ROUGE " + nom + " : " + e.message.split("\n")[0]); }
}
const une = (liste, op, chemin) => {
  assert.equal(liste.length, 1, `une seule écriture attendue, ${liste.length} reçues : ${JSON.stringify(liste).slice(0, 300)}`);
  assert.equal(liste[0].op, op);
  assert.equal(liste[0].chemin, chemin);
  return liste[0].data;
};

let echec = 0;
const SEULEMENT_VUES = process.argv.includes("--vues");
async function gestesSeance() {
  const p = await ouvrir("normal");
  const c = id => p.click("#" + id);
  await geste(p, "valider une série (superset : pas de repos)", () => c("valider-incl-1"), l => {
    const d = une(l, "set", "logs/" + ID); contratLog(d, false);
    assert.equal(d.sets.incl[1].done, true); assert.equal(d.sets.incl[1].reps, 11);
  });
  assert.equal(await p.isHidden("#minuteur"), true, "superset A : aucun repos");
  await geste(p, "valider la série du duo (repos lancé)", () => c("valider-nuque-1"), l => { contratLog(une(l, "set", "logs/" + ID), false); });
  assert.equal(await p.isVisible("#minuteur"), true, "le repos démarre après le duo");
  await geste(p, "dévalider une série", () => c("valider-incl-1"), l => {
    const d = une(l, "set", "logs/" + ID); contratLog(d, false);
    assert.deepEqual(Object.keys(d.sets.incl[1]).sort(), ["done", "kg", "reps"]); assert.equal(d.sets.incl[1].done, false);
  });
  await geste(p, "corriger une charge validée", async () => { await p.fill("#kg-incl-0", "7.5"); await p.dispatchEvent("#kg-incl-0", "change"); }, l => {
    const d = une(l, "set", "logs/" + ID); contratLog(d, false); assert.equal(d.sets.incl[0].kg, 7.5);
  });
  await geste(p, "basculer une variante", async () => { await c("etape-latp"); await c("variante-latp"); }, l => {
    const d = une(l, "set", "logs/" + ID); contratLog(d, false); assert.equal(d.swap.latp, true);
  });
  await geste(p, "noter", () => p.fill("#seance-notes", "Coude gauche sensible au curl incliné."), l => {
    const d = une(l, "set", "logs/" + ID); contratLog(d, false); assert.equal(d.notes, "Coude gauche sensible au curl incliné.");
  });
  await geste(p, "terminer la séance", async () => { await p.click("body"); await c("seance-terminer"); }, l => { contratLog(une(l, "set", "logs/" + ID), true); });
  await geste(p, "changer le planning d'un jour", async () => { await c("jour-2026-12-09"); await c("plan-3-dospecs"); }, l => {
    assert.deepEqual(une(l, "set", "plan/main"), { days: { 1: "jambes", 3: "dospecs", 4: "bras", 6: "dospecs" } });
  });
  const avant = await p.evaluate(() => JSON.parse(JSON.stringify(window.__banc.base.logs["2026-12-08_jambes"])));
  await geste(p, "supprimer une séance", async () => { await c("jour-2026-12-08"); await c("supprimer-2026-12-08_jambes"); }, l => { une(l, "delete", "logs/2026-12-08_jambes"); });
  await geste(p, "annuler la suppression", () => c("annonce-annuler"), l => {
    const d = une(l, "set", "logs/2026-12-08_jambes"); contratLog(d, true); assert.deepEqual(d, avant);
  });
  await p.evaluate(() => { window.__banc.echouer = "unavailable"; });
  await geste(p, "écriture refusée : la séance reste en file", async () => { await c("jour-2026-12-10"); await c("ouvrir-" + ID); await c("etape-conc"); await c("valider-conc-0"); }, l => { assert.equal(l.length, 1); });
  assert.match(await p.textContent("#statut"), /gardée sur cet appareil/);
  await p.evaluate(() => { window.__banc.echouer = null; });
  await geste(p, "geste suivant : la file repart", () => c("valider-conc-1"), l => {
    const d = une(l, "set", "logs/" + ID); contratLog(d, true); assert.equal(d.sets.conc.filter(s => s.done).length, 2);
  });

  const h = await ouvrir("sans-base");
  await geste(h, "sans base : rien n'est écrit, le cache garde la série", () => h.click("#valider-warm-0"), l => { assert.equal(l.length, 0); });
  const cache = await h.evaluate(() => JSON.parse(localStorage.getItem("carnet-muscu-v1")));
  for (const k of ["logs", "plan", "meals", "stock", "S", "weights", "programmes"]) assert.ok(k in cache, `cache sans ${k}`);
  contratLog(cache.logs[ID], false);
  assert.deepEqual(cache.logs[ID].sets.warm, [{ done: true }]);
  console.log("ok  cache hors ligne carnet-muscu-v1");
  assert.match(await h.textContent("#synchro"), /sur cet appareil/);
}
try {
  if (!SEULEMENT_VUES) await gestesSeance();
  await jouerVues(ouvrir, geste);
} catch (e) {
  echec = 1;
  console.log("ECHEC " + e.message);
}
await navigateur.close();
for (const e of erreurs) { console.log("ERREUR page : " + e); echec = 1; }
if (ROUGE) { echec = ROUGES.length ? 1 : echec; console.log(`${ROUGES.length} geste(s) vus rouges sur un champ hors contrat`); }
console.log(echec ? "Contrat d'écriture rompu" : "Contrat d'écriture tenu : chaque geste écrit la forme du cahier § 3");
process.exit(echec);
