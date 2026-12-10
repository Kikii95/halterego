// Preuve de « Copier la séance » et de « Télécharger en PDF » sur le vrai rendu : le faux `downloads` du banc garde le
// PDF, écrit ici dans banc/sortie/preuve/, puis lu par pdfinfo (une page, largeur de téléphone), compté (une annotation
// de lien par « Voir le geste », adresses exactes), sans mention d'outil, et converti en image par pdftoppm pour la
// relire. Contrôle aussi le bouton masqué sans `downloads`, les refus (`rate_limited`, `unavailable`, `declined`), la
// séance géante coupée en pages de 14 000 points au plus, et le texte copié.
// Usage : node banc/pdf.mjs [--rouge]   (--rouge : un « Voir le geste » est retiré de la base, le comptage doit échouer)
import { createRequire } from "node:module";
import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { homedir } from "node:os";
import { SEANCE_REELLE, ID_REELLE, ID_GEANTE } from "./fabriquer-seances.mjs";

const ICI = dirname(fileURLToPath(import.meta.url));
const PREUVE = join(ICI, "sortie", "preuve");
const CAPTURES = join(ICI, "..", "captures");
const require = createRequire(join(homedir(), ".nvm/versions/node/v22.19.0/lib/node_modules/@playwright/cli/node_modules/"));
const { chromium } = require("playwright-core");
const RECHERCHE = "https://www.youtube.com/results?search_query=";
const LARGEUR_TELEPHONE_MAX_PT = 500;
const HAUTEUR_PAGE_MAX_PT = 14000;
const EXOS_GEANTE = 120;
const ATTENTE_MS = 1900;
const ATTENTE_PDF_MS = 60000;
const ROUGE = process.argv.includes("--rouge");
const attendus = SEANCE_REELLE.blocs.flatMap(b => b.ex).filter(x => x.q).map(x => RECHERCHE + encodeURIComponent(x.q));
const echecs = [];
const verifier = (ok, texte) => { console.log(`${ok ? "ok   " : "ECHEC"} ${texte}`); if (!ok) echecs.push(texte); };

async function ouvrir(navigateur, banc, largeur, avant) {
  const ctx = await navigateur.newContext({ viewport: { width: largeur, height: 860 }, colorScheme: "dark", hasTouch: largeur < 600, isMobile: largeur < 600 });
  const page = await ctx.newPage();
  page.on("pageerror", e => echecs.push("erreur de page : " + e.message));
  await page.goto(pathToFileURL(join(ICI, "sortie", banc + ".html")).href + "#seances");
  await page.waitForTimeout(ATTENTE_MS);
  if (avant) await avant(page);
  return { ctx, page };
}

async function produirePdf(page, ligne, nom) {
  await page.click("#" + ligne);
  await page.waitForTimeout(300);
  await page.click("#seances-pdf");
  await page.waitForTimeout(50);
  const travail = await page.evaluate(() => [document.getElementById("seances-pdf")?.textContent, document.getElementById("seances-pdf")?.getAttribute("aria-busy")].join("|"));
  await page.waitForFunction(() => window.__banc.pdf || document.querySelector("#seances-statut")?.textContent, null, { timeout: ATTENTE_PDF_MS });
  const r = await page.evaluate(() => ({ pdf: window.__banc.pdf, statut: document.querySelector("#seances-statut")?.textContent }));
  if (!r.pdf) { verifier(false, `${nom} : aucun PDF reçu par downloads.save (statut « ${r.statut} »)`); return null; }
  const chemin = join(PREUVE, r.pdf.filename);
  writeFileSync(chemin, Buffer.from(r.pdf.base64, "base64"));
  return { chemin, travail, statut: r.statut, filename: r.pdf.filename, type: r.pdf.type };
}

function lirePdf(chemin) {
  const info = execFileSync("pdfinfo", ["-f", "1", "-l", "999", chemin], { encoding: "utf8" });
  const pages = Number(/^Pages:\s+(\d+)/m.exec(info)[1]);
  const tailles = [...info.matchAll(/^Page\s+\d+ size:\s+([\d.]+) x ([\d.]+) pts/gm)].map(m => [Number(m[1]), Number(m[2])]);
  const brut = readFileSync(chemin).toString("latin1");
  const liens = [...brut.matchAll(/\/URI \(([^)]*)\)/g)].map(m => m[1]);
  return { info, pages, tailles, liens, annotations: (brut.match(/\/Subtype \/Link/g) || []).length, outil: /jspdf|html2canvas|claude/i.test(brut) };
}

async function preuveSeanceReelle(navigateur) {
  const { ctx, page } = await ouvrir(navigateur, "une", 400, ROUGE ? async p => {
    await p.evaluate(([id, doc]) => { const d = JSON.parse(JSON.stringify(doc)); delete d.blocs[1].ex[0].q; window.__banc.db.pousser("seances_externes", id, d); }, [ID_REELLE, SEANCE_REELLE]);
    await p.waitForTimeout(300);
  } : null);
  const r = await produirePdf(page, "seance-ext-" + ID_REELLE, "séance réelle");
  if (r) {
    const p = lirePdf(r.chemin);
    verifier(r.travail === "Fabrication du PDF…|true", `le bouton montre qu'il travaille (« ${r.travail} »)`);
    verifier(r.statut === "PDF enregistré.", `message après l'enregistrement : « ${r.statut} »`);
    verifier(r.filename === ID_REELLE + ".pdf" && r.type === "application/pdf", `fichier ${r.filename} (${r.type})`);
    verifier(p.pages === 1, `une seule page (${p.pages})`);
    const [l, h] = p.tailles[0] || [0, 0];
    verifier(l > 0 && l <= LARGEUR_TELEPHONE_MAX_PT && h > l, `format téléphone, page haute : ${l} x ${h} pt`);
    verifier(p.annotations === attendus.length && p.liens.length === attendus.length, `${p.annotations} liens cliquables pour ${attendus.length} « Voir le geste » (échauffement compris)`);
    verifier(attendus.every(u => p.liens.includes(u)), "chaque lien pointe vers la recherche vidéo exacte de son geste");
    verifier(!p.outil, "aucune mention d'outil dans le fichier");
    execFileSync("pdftoppm", ["-png", "-r", "96", "-singlefile", r.chemin, join(CAPTURES, "pdf-" + ID_REELLE)]);
    console.log(`PDF : ${r.chemin}\nImage : ${join(CAPTURES, "pdf-" + ID_REELLE + ".png")}`);
  }
  await ctx.close();
}

async function preuveCopie(navigateur) {
  const { ctx, page } = await ouvrir(navigateur, "une", 1500, p => p.evaluate(() => Object.defineProperty(navigator, "clipboard", { value: { writeText: async t => { window.__copie = t; } } })));
  await page.click("#seances-copier");
  await page.waitForTimeout(200);
  const [texte, statut] = await page.evaluate(() => [window.__copie || "", document.getElementById("seances-statut")?.textContent]);
  writeFileSync(join(PREUVE, ID_REELLE + ".txt"), texte);
  verifier(statut === "Séance copiée." && texte.startsWith(SEANCE_REELLE.titre), `copie : « ${statut} », le texte commence par le titre`);
  const conseil = texte.indexOf("LA FOURCHETTE CHOISIT TA CHARGE"), premierBloc = texte.indexOf("ÉCHAUFFEMENT");
  verifier(conseil > 0 && conseil < premierBloc, "le conseil principal précède les blocs dans le texte copié");
  verifier(attendus.every(u => texte.includes(u)) && !/Amie|Claude/.test(texte) && !texte.includes("<"), "liens en clair, ni nom ni mention d'outil, aucun balisage");
  await ctx.close();
}

async function preuveRefus(navigateur) {
  const sans = await ouvrir(navigateur, "une-sans-telechargement", 400, p => p.click("#seance-ext-" + ID_REELLE));
  verifier(await sans.page.evaluate(() => !!document.getElementById("seances-copier") && !document.getElementById("seances-pdf")), "sans downloads : « Copier » présent, « Télécharger en PDF » masqué");
  await sans.ctx.close();
  for (const [code, message, garde] of [["rate_limited", "Réessaie dans un instant.", true], ["declined", "", true], ["unavailable", "Téléchargement impossible ici.", false]]) {
    const { ctx, page } = await ouvrir(navigateur, "une", 1500, p => p.evaluate(c => { window.__banc.refusPdf = c; }, code));
    await page.click("#seances-pdf");
    await page.waitForFunction(() => document.getElementById("seances-pdf")?.getAttribute("aria-busy") !== "true", null, { timeout: ATTENTE_PDF_MS });
    const [statut, bouton] = await page.evaluate(() => [document.getElementById("seances-statut")?.textContent || "", !!document.getElementById("seances-pdf")]);
    verifier(statut === message && bouton === garde, `refus ${code} : « ${statut} », bouton ${bouton ? "gardé" : "masqué"}`);
    await ctx.close();
  }
}

async function preuveGeante(navigateur) {
  const { ctx, page } = await ouvrir(navigateur, "volume", 1500, async p => { await p.fill("#seances-recherche", "géante"); await p.waitForTimeout(300); });
  const r = await produirePdf(page, "seance-ext-" + ID_GEANTE, "séance géante");
  if (r) {
    const p = lirePdf(r.chemin);
    verifier(p.pages > 1 && p.tailles.every(([, h]) => h <= HAUTEUR_PAGE_MAX_PT), `séance géante coupée en ${p.pages} pages de ${p.tailles.map(([, h]) => h).join(", ")} pt`);
    verifier(p.annotations === EXOS_GEANTE, `séance géante : ${p.annotations} liens sur ${EXOS_GEANTE}`);
  }
  await ctx.close();
}

mkdirSync(PREUVE, { recursive: true });
const navigateur = await chromium.launch({ args: ["--font-render-hinting=none"] });
try {
  await preuveSeanceReelle(navigateur);
  if (!ROUGE) { await preuveCopie(navigateur); await preuveRefus(navigateur); await preuveGeante(navigateur); }
} finally {
  await navigateur.close();
}
console.log(echecs.length ? `${echecs.length} défaut(s)` : "PDF et copie prouvés : une page de téléphone, liens exacts, refus traités, coupe au-delà de 14 000 points");
process.exit(echecs.length ? 1 : 0);
