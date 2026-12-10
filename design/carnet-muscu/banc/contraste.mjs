// Contrastes WCAG 2.1 des tokens de la page (un seul thème, sombre) : texte 4,5:1, formes 3:1. Code 1 sous un seuil.
// Usage : node banc/contraste.mjs [--rouge]   (--rouge : texte-3 assombri, le contrôle doit échouer)
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ICI = dirname(fileURLToPath(import.meta.url));
const SEUIL_TEXTE = 4.5;
const SEUIL_FORME = 3;
const css = readFileSync(join(ICI, "..", "src", "css", "tokens.css"), "utf8");
const T = Object.fromEntries([...css.matchAll(/--([a-z0-9-]+):\s*(#[0-9A-Fa-f]{6})/g)].map(m => [m[1], m[2]]));
if (process.argv.includes("--rouge")) T["texte-3"] = "#4a4a4e";

function luminance(hex) {
  const canal = i => { const v = parseInt(hex.slice(1 + 2 * i, 3 + 2 * i), 16) / 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
  return 0.2126 * canal(0) + 0.7152 * canal(1) + 0.0722 * canal(2);
}
const contraste = (a, b) => { const [h, l] = [luminance(a), luminance(b)].sort((x, y) => y - x); return (h + 0.05) / (l + 0.05); };

const FONDS = ["fond", "creux", "surface", "surface-haute"];
const PAIRES = [
  ...FONDS.flatMap(f => ["texte", "texte-2", "texte-3", "signal-texte", "alerte"].map(t => [t, f, SEUIL_TEXTE])),
  ["signal-texte", "signal-doux", SEUIL_TEXTE],
  ["sur-inverse", "inverse", SEUIL_TEXTE],
  ...FONDS.flatMap(f => [["signal", f, SEUIL_FORME], ["contour-champ", f, SEUIL_FORME]]),
];
let echecs = 0;
for (const [texte, fond, seuil] of PAIRES) {
  const c = contraste(T[texte], T[fond]);
  if (c < seuil) { echecs++; console.log(`ECHEC ${texte} ${T[texte]} sur ${fond} ${T[fond]} = ${c.toFixed(2)} (seuil ${seuil})`); }
}
console.log(echecs ? `${echecs} paire(s) sous le seuil` : `Contrastes conformes : ${PAIRES.length} paires`);
process.exit(echecs ? 1 : 0);
