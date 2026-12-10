// Assemble la source découpée en UN index.html (CSS et JS inlinés) : la plateforme n'accepte qu'un document.
// Les fichiers JS sont des modules (testables par node) : imports et exports sont retirés, tout tient dans une portée.
// Contrôles avant d'écrire (code 1 au moindre écart) : 300 lignes par fichier, 50 lignes par fonction, aucun nom
// déclaré deux fois, aucun appel interdit par le cadre claude.ai, aucun script externe hors cdnjs, aucune valeur en px au-delà des filets de 2 px.
// Usage : node assembler.mjs [--rouge]   (--rouge : fabrique un défaut de chaque sorte pour voir les contrôles échouer)
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ICI = dirname(fileURLToPath(import.meta.url));
const SRC = join(ICI, "src");
const CSS = ["tokens.css", "composants.css", "coquille.css", "seance.css", "vues.css", "nutrition.css", "suivi.css", "reglages.css", "reperes.css", "seances.css", "effets.css"].map(f => "css/" + f);
const JS = ["programmes", "calculs", "calculs-nutrition", "calculs-suivi", "calculs-seances", "outils", "donnees", "routeur", "coquille", "seance-etat", "seance-repos",
  "seance-semaine", "seance-exercice", "seance-vue", "vues-communes", "nutrition-etat", "nutrition-jour", "nutrition-ajout", "nutrition-stock",
  "nutrition-vue", "suivi-semaine", "suivi-progression", "suivi-vue", "reglages-vue", "reperes-etudes-donnees", "reperes-etudes-donnees-2",
  "reperes-etudes", "seances-fiche", "seances-pdf", "seances-vue", "reperes-vue", "demarrage"].map(f => `js/${f}.js`);
const MAX_LIGNES_FICHIER = 300;
const MAX_LIGNES_FONCTION = 50;
const PX_PERMIS = 2;
const INTERDITS = [/\.innerHTML\b/, /\balert\(/, /\bconfirm\(/, /\bprompt\(/, /window\.open\(/, /\bfetch\(/, /\beval\(/, /#(settings|sidebar|customize|upgrade|downloads)\b/];
const SCRIPTS_PERMIS = "https://cdnjs.cloudflare.com/";
const ROUGE = process.argv.includes("--rouge");

const lire = nom => readFileSync(join(SRC, nom), "utf8");
const sources = Object.fromEntries([...CSS, ...JS, "page.html"].map(n => [n, lire(n)]));
if (ROUGE) {
  sources["js/outils.js"] += "\nfunction longue() {\n" + "  void 0;\n".repeat(MAX_LIGNES_FONCTION + 1) + "}\nconst $ = 1;\ndocument.body.innerHTML = '';\n";
  sources["css/seance.css"] += "\n.rouge { width: 640px; }\n";
  sources["js/seances-pdf.js"] += '\nconst AILLEURS = "https://exemple.net/bibliotheque.js";\n';
}

const defauts = [];
function controlerFichier(nom, texte) {
  const lignes = texte.split("\n");
  if (lignes.length > MAX_LIGNES_FICHIER) defauts.push(`${nom} : ${lignes.length} lignes (max ${MAX_LIGNES_FICHIER})`);
  let debut = -1, fonction = "";
  lignes.forEach((l, i) => {
    const m = l.match(/^(?:export\s+)?(?:async\s+)?function\s+([\w$]+)/);
    if (m) { debut = i; fonction = m[1]; }
    if (debut >= 0 && l === "}") {
      if (i - debut + 1 > MAX_LIGNES_FONCTION) defauts.push(`${nom} : ${fonction}() fait ${i - debut + 1} lignes (max ${MAX_LIGNES_FONCTION})`);
      debut = -1;
    }
  });
}
function controlerJs(nom, texte) {
  for (const r of INTERDITS) if (r.test(texte)) defauts.push(`${nom} : appel interdit ${r}`);
  for (const m of texte.matchAll(/["'](https?:\/\/[^"']+\.js)["']/g)) if (!m[1].startsWith(SCRIPTS_PERMIS)) defauts.push(`${nom} : script externe hors cdnjs ${m[1]}`);
}
function controlerCss(nom, texte) {
  texte.split("\n").forEach((l, i) => {
    if (/^\s*--(lueur|ombre|anneau)/.test(l)) return;
    for (const m of l.matchAll(/(\d+(?:\.\d+)?)px/g)) if (+m[1] > PX_PERMIS) defauts.push(`${nom}:${i + 1} : ${m[0]} (valeur absolue de mise en page)`);
  });
}
function declarations() {
  const vus = new Map();
  for (const nom of JS) {
    for (const m of sources[nom].matchAll(/^(?:export\s+)?(?:async\s+)?(?:function\*?|const|let|class)\s+([A-Za-z_$][\w$]*)/gm)) {
      if (vus.has(m[1])) defauts.push(`${m[1]} déclaré deux fois : ${vus.get(m[1])} et ${nom}`);
      else vus.set(m[1], nom);
    }
  }
}
const sansModules = code => code.replace(/^import\s[\s\S]*?from\s+"[^"]+";\s*$/gm, "").replace(/^export\s+(?=(async\s+)?(function|const|let|class)\b)/gm, "");

for (const [nom, texte] of Object.entries(sources)) controlerFichier(nom, texte);
JS.forEach(n => controlerJs(n, sources[n]));
CSS.forEach(n => controlerCss(n, sources[n]));
declarations();
if (defauts.length) {
  console.log(defauts.map(d => "ECHEC " + d).join("\n") + `\n${defauts.length} défaut(s) : index.html non écrit`);
  process.exit(1);
}
const css = CSS.map(n => sources[n].trim()).join("\n\n");
const js = '(() => {\n"use strict";\n' + JS.map(n => sansModules(sources[n]).trim()).join("\n\n") + "\n})();";
const page = sources["page.html"].replace("/*CSS*/", () => css).replace("/*JS*/", () => js);
writeFileSync(join(ICI, "index.html"), page);
console.log(`index.html : ${page.split("\n").length} lignes, ${Buffer.byteLength(page)} octets, ${CSS.length} feuilles, ${JS.length} scripts`);
