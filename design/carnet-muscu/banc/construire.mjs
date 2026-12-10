// Banc local : index.html servi par une fausse base en mémoire, même surface que claude.use("db") telle que la page
// l'appelle (collection(c).onSnapshot, collection(c).doc(id).set/delete). Chaque écriture est consignée dans
// window.__banc.ecritures ; window.__banc.echouer = "code" fait échouer les suivantes. Heure figée par __COCKPIT_MAINTENANT__.
// Faux `downloads` (save garde le PDF dans window.__banc.pdf). Produit banc/sortie/{normal,depart,lendemain,vide,volume,lent,sans-base,une}.html (lendemain : jour vide, veille remplie). Usage : node banc/construire.mjs (après assembler et fabriquer)
import { readFileSync, writeFileSync, readdirSync, existsSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { HEURE } from "./fabriquer.mjs";

const ICI = dirname(fileURLToPath(import.meta.url));
const SORTIE = join(ICI, "sortie");
const HEURE_DEPART = "2026-12-12T09:30:00+01:00";
const HEURE_LENDEMAIN = "2026-12-11T12:30:00+01:00";

function lireInstantane(dossier) {
  const base = {};
  if (!existsSync(dossier)) return base;
  for (const c of readdirSync(dossier, { withFileTypes: true }).filter(d => d.isDirectory())) {
    base[c.name] = {};
    for (const f of readdirSync(join(dossier, c.name)).filter(x => x.endsWith(".json"))) base[c.name][f.slice(0, -5)] = JSON.parse(readFileSync(join(dossier, c.name, f), "utf8"));
  }
  return base;
}

function fausseBase() {
  const banc = window.__banc, abonnes = {};
  const copie = v => JSON.parse(JSON.stringify(v));
  const instantane = c => ({ docs: Object.entries(banc.base[c] || {}).map(([id, d]) => ({ id, data: () => copie(d) })), metadata: { fromCache: false } });
  const prevenir = c => setTimeout(() => (abonnes[c] || []).forEach(f => f(instantane(c))), banc.delai);
  async function ecrire(op, c, id, data) {
    banc.ecritures.push({ op, chemin: c + "/" + id, data: data === undefined ? null : copie(data) });
    if (banc.echouer) throw Object.assign(new Error("refus"), { code: banc.echouer });
    banc.base[c] = banc.base[c] || {};
    if (op === "set") banc.base[c][id] = copie(data);
    if (op === "delete") delete banc.base[c][id];
    prevenir(c);
  }
  const doc = (c, id) => ({ set: d => ecrire("set", c, id, d), delete: () => ecrire("delete", c, id) });
  return {
    collection: c => ({ onSnapshot(ok) { (abonnes[c] = abonnes[c] || []).push(ok); prevenir(c); return () => {}; }, doc: id => doc(c, id) }),
    pousser(c, id, d) { banc.base[c] = banc.base[c] || {}; banc.base[c][id] = copie(d); prevenir(c); },
  };
}

/** Faux `downloads` : `save` garde le PDF en base64 (lu par banc/pdf.mjs) ; `__banc.refusPdf = "code"` le fait refuser. */
function fauxTelechargements() {
  const banc = window.__banc;
  return {
    async save({ filename, data }) {
      if (banc.refusPdf) throw Object.assign(new Error("refus"), { code: banc.refusPdf });
      const octets = new Uint8Array(await data.arrayBuffer());
      let brut = "";
      for (let i = 0; i < octets.length; i += 32768) brut += String.fromCharCode(...octets.subarray(i, i + 32768));
      banc.pdf = { filename, type: data.type, base64: btoa(brut) };
    },
  };
}

function amorce(o) {
  const base = o.sansBase ? "window.claude = { use: async () => null };"
    : `window.__banc.db = (${fausseBase.toString()})(); window.__banc.downloads = ${o.sansTelechargement ? "null" : `(${fauxTelechargements.toString()})()`};
window.claude = { use: async nom => (nom === "db" ? window.__banc.db : nom === "downloads" ? window.__banc.downloads : null) };`;
  return `<script>\nwindow.__COCKPIT_MAINTENANT__ = ${Date.parse(o.heure)};\nwindow.__banc = { base: ${JSON.stringify(o.base)}, ecritures: [], echouer: null, delai: ${o.delai || 0} };\n${base}\n</script>`;
}

// Le squelette que la plateforme pose autour de la page publiée.
const SQUELETTE = `<!doctype html><html><head><meta charset=utf8><meta name=viewport content="width=device-width,initial-scale=1,viewport-fit=cover"><style>:root{color-scheme:light;box-sizing:border-box;padding-top:env(safe-area-inset-top,0px);padding-bottom:env(safe-area-inset-bottom,0px)}body{margin:0;padding:0;font:14px -apple-system,BlinkMacSystemFont,sans-serif;background:#faf9f5;color:#141413}img{max-width:100%}[hidden]:not([hidden=until-found i]){display:none!important}</style></head><body>`;

const page = readFileSync(join(ICI, "..", "index.html"), "utf8");
const JEUX = [
  { nom: "normal", donnees: "normal", heure: HEURE },
  { nom: "depart", donnees: "normal", heure: HEURE_DEPART },
  { nom: "lendemain", donnees: "normal", heure: HEURE_LENDEMAIN },
  { nom: "vide", donnees: "vide", heure: HEURE },
  { nom: "volume", donnees: "volume", heure: HEURE },
  { nom: "lent", donnees: "normal", heure: HEURE, delai: 60000 },
  { nom: "sans-base", donnees: "normal", heure: HEURE, sansBase: true },
  { nom: "une", donnees: "une", heure: HEURE },
  { nom: "une-sans-telechargement", donnees: "une", heure: HEURE, sansTelechargement: true },
];
mkdirSync(SORTIE, { recursive: true });
for (const j of JEUX) {
  const base = lireInstantane(join(ICI, "donnees", j.donnees));
  writeFileSync(join(SORTIE, j.nom + ".html"), SQUELETTE + "\n" + amorce({ ...j, base }) + "\n" + page + "\n</body></html>");
}
console.log(`Banc : ${JEUX.map(j => j.nom).join(", ")} dans banc/sortie`);
