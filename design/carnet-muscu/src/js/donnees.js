// Couche de données : base `db` de la page + cache hors ligne `carnet-muscu-v1`. Seule porte de lecture et d'écriture.
// Contrat (cahier § 3) : aucun nom de collection ni de champ ne change ici.
const CLE_CACHE = "carnet-muscu-v1";
const COLLECTIONS = ["logs", "plan", "meals", "stock", "settings", "weights", "programmes", "seances_externes"];
const EN_TABLEAU = ["meals", "stock", "weights", "programmes", "seances_externes"];
const DELAI_ECRITURE_MS = 700;
const DELAI_CONNEXION_LENTE_MS = 4000;
const REGLAGES_DEFAUT = { kcal: 2700, prot: 130, bonus: 200, sessions: 3 };
const PLAN_DEFAUT = { days: { 1: "jambes", 4: "bras", 6: "dospecs" } };

const copie = o => JSON.parse(JSON.stringify(o));
const D = {
  logs: {}, plan: copie(PLAN_DEFAUT), meals: [], stock: [], S: { ...REGLAGES_DEFAUT }, weights: [], programmes: [], seances_externes: [],
  db: null, etat: "attente", recues: new Set(), erreur: "", depuisCache: false,
};
const FILE = { sales: new Set(), enCours: null, minuteur: 0 };
const ECOUTEURS = new Set();

function surChangement(fn) { ECOUTEURS.add(fn); }
function prevenir(quoi) { ECOUTEURS.forEach(fn => { try { fn(quoi); } catch (e) { console.error(e); } }); }
/** Vrai tant qu'une collection attendue n'a pas répondu et qu'aucun cache ne la remplace : le rendu montre un squelette. */
const enAttente = col => !D.depuisCache && D.etat !== "local" && !D.recues.has(col);

function lireCache() {
  try {
    const c = JSON.parse(localStorage.getItem(CLE_CACHE));
    if (!c || typeof c !== "object") return;
    D.logs = c.logs || {};
    if (c.plan && c.plan.days) D.plan = c.plan;
    D.meals = c.meals || []; D.stock = c.stock || []; D.S = { ...D.S, ...(c.S || {}) };
    D.weights = c.weights || []; D.programmes = c.programmes || []; D.seances_externes = c.seances_externes || [];
    D.depuisCache = Object.keys(D.logs).length > 0;
  } catch { /* cache illisible ou stockage bloqué : la page part de zéro */ }
}
function ecrireCache() {
  const { logs, plan, meals, stock, S, weights, programmes, seances_externes } = D;
  try { localStorage.setItem(CLE_CACHE, JSON.stringify({ logs, plan, meals, stock, S, weights, programmes, seances_externes })); } catch { /* stockage bloqué */ }
}
function poserErreur(texte) { if (D.erreur !== texte) { D.erreur = texte; prevenir("etat"); } }

// ── Séances : file d'écriture, une à la fois, regroupée après la dernière frappe ──
const seanceEnEcriture = id => FILE.sales.has(id) || FILE.enCours === id;
const seancesEnAttente = () => FILE.sales.size + (FILE.enCours ? 1 : 0);
function retenirSeance(id) {
  ecrireCache();
  prevenir("logs");
  if (!D.db) return;
  FILE.sales.add(id);
  clearTimeout(FILE.minuteur);
  FILE.minuteur = setTimeout(viderFile, DELAI_ECRITURE_MS);
}
async function viderFile() {
  if (FILE.enCours || !FILE.sales.size || !D.db) return;
  const id = [...FILE.sales][0];
  FILE.sales.delete(id);
  FILE.enCours = id;
  let reussi = true;
  try {
    if (D.logs[id]) await D.db.collection("logs").doc(id).set(D.logs[id]);
    poserErreur("");
  } catch (e) {
    reussi = false;
    FILE.sales.add(id);
    poserErreur(`Séance gardée sur cet appareil, envoi au prochain geste (${(e && e.code) || "réseau"}).`);
  }
  FILE.enCours = null;
  if (reussi && FILE.sales.size) viderFile();
}
addEventListener("online", () => viderFile());

// ── Autres documents : écrits tout de suite, appliqués en local d'abord ──
function appliquer(col, id, data) {
  if (col === "logs") { if (data) D.logs[id] = data; else delete D.logs[id]; return; }
  if (col === "plan" && id === "main") { D.plan = data && data.days ? data : copie(PLAN_DEFAUT); return; }
  if (col === "settings" && id === "main") { D.S = { ...REGLAGES_DEFAUT, ...(data || {}) }; return; }
  if (!EN_TABLEAU.includes(col)) return;
  const reste = D[col].filter(x => x.id !== id);
  D[col] = data ? [...reste, { id, ...data }] : reste;
}
async function ecrireDoc(col, id, data) {
  appliquer(col, id, copie(data));
  ecrireCache();
  prevenir(col);
  if (!D.db) return true;
  try { await D.db.collection(col).doc(id).set(data); poserErreur(""); return true; } catch (e) {
    poserErreur(`Pas enregistré dans la base (${(e && e.code) || "réseau"}) : gardé sur cet appareil.`);
    return false;
  }
}
async function supprimerDoc(col, id) {
  if (col === "logs") { FILE.sales.delete(id); }
  appliquer(col, id, null);
  ecrireCache();
  prevenir(col);
  if (!D.db) return true;
  try { await D.db.collection(col).doc(id).delete(); poserErreur(""); return true; } catch (e) {
    poserErreur(`Suppression non transmise (${(e && e.code) || "réseau"}).`);
    return false;
  }
}

// ── Lecture : une souscription par collection, fusion sans écraser une séance en cours d'écriture ──
const aPlat = docs => docs.map(d => ({ id: d.id, ...d.data }));
const RANGEMENTS = {
  logs: docs => {
    const neuf = {};
    docs.forEach(d => { neuf[d.id] = d.data; });
    for (const id of [...FILE.sales, FILE.enCours]) if (id && D.logs[id]) neuf[id] = D.logs[id];
    D.logs = neuf;
  },
  plan: docs => { const m = docs.find(d => d.id === "main"); if (m && m.data.days) D.plan = m.data; },
  settings: docs => { const m = docs.find(d => d.id === "main"); if (m) D.S = { ...REGLAGES_DEFAUT, ...m.data }; },
  meals: docs => { D.meals = aPlat(docs); },
  stock: docs => { D.stock = aPlat(docs); },
  weights: docs => { D.weights = aPlat(docs); },
  programmes: docs => { D.programmes = aPlat(docs); },
  seances_externes: docs => { D.seances_externes = aPlat(docs); },
};

/** Tout le carnet en un objet, pour « Copier l'export » (premier pont vers l'app HaltèrEgo). */
function exporter() {
  const { logs, plan, meals, stock, S, weights, programmes, seances_externes } = D;
  return copie({ logs, plan, meals, stock, settings: S, weights, programmes, seances_externes });
}
function recevoir(col, snap) {
  const docs = (snap && snap.docs) || [];
  if (snap && snap.metadata && snap.metadata.fromCache && !docs.length) return;
  const lus = docs.map(d => ({ id: d.id, data: copie((typeof d.data === "function" ? d.data() : d.data) || {}) }));
  try { RANGEMENTS[col](lus); } catch (e) { console.error(col, e); }
  D.recues.add(col);
  if (D.recues.size === COLLECTIONS.length && D.etat !== "synchro") { D.etat = "synchro"; prevenir("etat"); }
  ecrireCache();
  prevenir(col);
}
async function brancherBase() {
  const lent = setTimeout(() => { if (D.etat === "attente") { D.etat = "lent"; prevenir("etat"); } }, DELAI_CONNEXION_LENTE_MS);
  let db = null;
  try { db = await (window.claude && window.claude.use ? window.claude.use("db") : null); } catch { db = null; }
  clearTimeout(lent);
  if (!db) { D.etat = "local"; prevenir("etat"); return; }
  D.db = db;
  if (D.etat !== "synchro") { D.etat = "connexion"; prevenir("etat"); }
  for (const col of COLLECTIONS) {
    db.collection(col).onSnapshot(s => recevoir(col, s), e => poserErreur(`Lecture de ${col} interrompue (${(e && e.code) || "erreur"}), recharge la page.`));
  }
}
