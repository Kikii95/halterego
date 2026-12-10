// Captures des états de la séance, de la nutrition, du suivi, des réglages et des repères à 400 px et 1500 px, et mesures : défilement horizontal, identifiants en double,
// erreurs de page ou de console, cibles tactiles sous 44 px, texte « null », « undefined » ou « NaN » affiché. Sort en code 1 au moindre défaut.
// Usage : node banc/capturer.mjs [--rouge] [--seulement=<motif du nom d'état>]   (--rouge : fabrique un débordement, un doublon et une petite cible)
import { createRequire } from "node:module";
import { mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { homedir } from "node:os";

const ICI = dirname(fileURLToPath(import.meta.url));
const SORTIE = join(ICI, "..", "captures");
const require = createRequire(join(homedir(), ".nvm/versions/node/v22.19.0/lib/node_modules/@playwright/cli/node_modules/"));
const { chromium } = require("playwright-core");
const ATTENTE_MS = 1900;
const CIBLE_PX = 44;
const TOLERANCE_PX = 0.5;
const ROUGE = process.argv.includes("--rouge");
const VUES = [{ nom: "400", largeur: 400, hauteur: 860 }, { nom: "1500", largeur: 1500, hauteur: 900 }];
const clic = (...ids) => async p => { for (const id of ids) { await p.click("#" + id); await p.waitForTimeout(250); } };
const ETATS = [
  { nom: "01-depart", banc: "depart" },
  { nom: "02-exercice-en-cours", banc: "normal", entier: true },
  { nom: "03-repos", banc: "normal", geste: clic("valider-incl-1", "valider-nuque-1"), attente: 2500 },
  { nom: "04-terminee", banc: "normal", geste: clic("seance-terminer") },
  { nom: "05-variante", banc: "normal", geste: clic("etape-latp", "variante-latp") },
  { nom: "06-semaine-jour", banc: "normal", geste: clic("jour-2026-12-08") },
  { nom: "07-base-vide", banc: "vide" },
  { nom: "08-sans-base", banc: "sans-base" },
  { nom: "09-attente", banc: "lent", attente: 400 },
  { nom: "10-volume", banc: "volume" },
  { nom: "11-nutrition", banc: "normal", ancre: "#nutrition", entier: true },
  { nom: "12-nutrition-calcul-stock", banc: "normal", ancre: "#nutrition", geste: clic("nutrition-calcul-bascule", "nutrition-stock-bascule", "produit-repas-s1"), entier: true , attente: 1300 },
  { nom: "13-nutrition-edition", banc: "normal", ancre: "#nutrition", geste: clic("modifier-repas-m1") },
  { nom: "14-nutrition-copier-hier", banc: "lendemain", ancre: "#nutrition" },
  { nom: "15-nutrition-vide", banc: "vide", ancre: "#nutrition", entier: true },
  { nom: "16-nutrition-volume", banc: "volume", ancre: "#nutrition", geste: clic("nutrition-historique-bascule"), entier: true },
  { nom: "17-nutrition-attente", banc: "lent", ancre: "#nutrition", attente: 400 },
  { nom: "18-suivi", banc: "normal", ancre: "#suivi", entier: true },
  { nom: "19-suivi-historique", banc: "normal", ancre: "#suivi", geste: clic("suivi-force-calcul-bascule", "suivi-historique-bascule", "suivi-seance-2026-12-08_jambes"), entier: true , attente: 1300 },
  { nom: "20-suivi-vide", banc: "vide", ancre: "#suivi", entier: true },
  { nom: "21-suivi-volume", banc: "volume", ancre: "#suivi", geste: clic("suivi-historique-bascule"), entier: true },
  { nom: "22-reglages", banc: "normal", ancre: "#reglages", geste: clic("reglages-calcul-bascule"), entier: true , attente: 1300 },
  { nom: "23-reglages-export", banc: "normal", ancre: "#reglages", geste: async p => { await p.evaluate(() => Object.defineProperty(navigator, "clipboard", { value: { writeText: async t => { window.__copie = t; } } })); await clic("reglages-copier")(p); } },
  { nom: "24-reglages-sans-base", banc: "sans-base", ancre: "#reglages" },
  { nom: "25-reperes-etudes", banc: "normal", ancre: "#reperes", entier: true },
  { nom: "26-reperes-ancre-echec", banc: "normal", ancre: "#echec" },
  { nom: "27-reperes-tout-deplie", banc: "normal", ancre: "#reperes", geste: clic("etudes-tout"), entier: true },
  { nom: "28-seances-vide", banc: "vide", ancre: "#seances" },
  { nom: "29-seances-une", banc: "une", ancre: "#seances", geste: clic("seance-ext-dos-denteles"), entier: true },
  { nom: "30-seances-typique", banc: "normal", ancre: "#seances", entier: true },
  { nom: "31-seances-copiee", banc: "normal", ancre: "#seances", geste: async p => { await p.evaluate(() => Object.defineProperty(navigator, "clipboard", { value: { writeText: async t => { window.__copie = t; } } })); await clic("seance-ext-dos-denteles", "seances-copier")(p); } },
  { nom: "32-seances-volume", banc: "volume", ancre: "#seances", entier: true },
  { nom: "33-seances-recherche", banc: "volume", ancre: "#seances", geste: async p => { await p.fill("#seances-recherche", "dentel"); await p.waitForTimeout(250); } },
  { nom: "34-seances-sans-base", banc: "sans-base", ancre: "#seances" },
  { nom: "35-seances-attente", banc: "lent", ancre: "#seances", attente: 400 },
];
const SEULEMENT = (process.argv.find(a => a.startsWith("--seulement=")) || "").slice("--seulement=".length);

function mesurer() {
  const visible = e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== "hidden"; };
  const petites = [...document.querySelectorAll("button, a[href], input, select, textarea")].filter(visible).filter(e => {
    const r = e.getBoundingClientRect();
    return r.height < 44 - 0.5 || (e.matches("button, a") && r.width < 44 - 0.5);
  }).map(e => `${e.id || e.tagName.toLowerCase()} (${Math.round(e.getBoundingClientRect().width)}×${Math.round(e.getBoundingClientRect().height)})`);
  return {
    debord: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    doublons: [...document.querySelectorAll("[id]")].map(e => e.id).filter((id, i, t) => t.indexOf(id) !== i),
    petites, sansId: [...document.querySelectorAll("button, input, textarea, select")].filter(e => !e.id).length,
    suspects: (document.querySelector(".principal").innerText.match(/\b(null|undefined|NaN|Infinity)\b|\[object/g) || []),
  };
}

mkdirSync(SORTIE, { recursive: true });
const navigateur = await chromium.launch({ args: ["--font-render-hinting=none"] });
let defauts = 0;
for (const vue of VUES) {
  for (const etat of ETATS.filter(e => e.nom.includes(SEULEMENT))) {
    const ctx = await navigateur.newContext({ viewport: { width: vue.largeur, height: vue.hauteur }, colorScheme: "dark", hasTouch: vue.largeur < 600, isMobile: vue.largeur < 600 });
    const page = await ctx.newPage(), erreurs = [];
    page.on("pageerror", e => erreurs.push(e.message));
    page.on("console", m => { if (m.type() === "error" && !/fonts\.g/.test(m.text())) erreurs.push("console : " + m.text()); });
    await page.goto(pathToFileURL(join(ICI, "sortie", etat.banc + ".html")).href + (etat.ancre || ""));
    await page.waitForTimeout(ATTENTE_MS);
    if (etat.geste) await etat.geste(page);
    if (ROUGE) await page.evaluate(() => { document.querySelector(".principal").append("null"); const d = document.createElement("div"); d.id = "marque"; d.style.width = "3000px"; d.style.height = "1px"; document.body.append(d); const b = document.createElement("button"); b.textContent = "x"; document.querySelector(".principal").prepend(b); });
    await page.waitForTimeout(etat.attente || 300);
    const m = await page.evaluate(mesurer);
    await page.screenshot({ path: join(SORTIE, `${vue.nom}-${etat.nom}.png`), fullPage: !!etat.entier });
    const liste = [];
    if (m.debord > 0) liste.push(`défilement horizontal de ${m.debord} px`);
    if (m.doublons.length) liste.push(`identifiants en double : ${m.doublons.join(", ")}`);
    if (m.petites.length) liste.push(`cibles sous ${CIBLE_PX} px : ${m.petites.join(", ")}`);
    if (m.sansId) liste.push(`${m.sansId} contrôle(s) sans id`);
    if (m.suspects.length) liste.push(`texte de valeur absente affiché : ${m.suspects.join(", ")}`);
    liste.push(...erreurs.map(e => "erreur " + e));
    defauts += liste.length;
    console.log(`${vue.nom}-${etat.nom}${liste.length ? "\n  ECHEC " + liste.join("\n  ECHEC ") : " : ok"}`);
    await ctx.close();
  }
}
await navigateur.close();
console.log(defauts ? `${defauts} défaut(s)` : `Aucun défaut mesuré : ${VUES.length * ETATS.filter(e => e.nom.includes(SEULEMENT)).length} captures dans captures/`);
process.exit(defauts ? 1 : 0);
