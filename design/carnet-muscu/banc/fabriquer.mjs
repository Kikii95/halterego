// Données de test du banc, à la forme du contrat (cahier § 3), déterministes. Elles ne vivent qu'ici, jamais dans la page.
// Jeux : normal (trois semaines de séances, repas et pesées, une séance en cours aujourd'hui, planning, cinq séances à
// proposer), vide (base sans document), volume (300 séances, repas sur 500 jours, 300 produits, 450 pesées, 102 séances à
// proposer), une (la seule séance à proposer réelle).
// Usage : node banc/fabriquer.mjs
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { PROGRAMMES_EMBARQUES as P } from "../src/js/programmes.js";
import { repasTypiques, stockTypique, pesees, joursAvant } from "./fabriquer-nutrition.mjs";
import { seancesTypiques, seancesVolume, seanceUnique } from "./fabriquer-seances.mjs";

const ICI = dirname(fileURLToPath(import.meta.url));
const RACINE = join(ICI, "donnees");
export const AUJOURDHUI = "2026-12-10";
export const HEURE = "2026-12-10T18:40:00+01:00";
const MS_MINUTE = 60000;
const DUREE_SEANCE_MIN = 55;
const SEANCES_VOLUME = 300;
const JOURS_REPAS = 20;
const JOURS_PESEES = 21;
const POIDS_DEPART = 63.8;
const JOURS_REPAS_VOLUME = 500;
const STOCK_VOLUME = 25;
const JOURS_PESEES_VOLUME = 630;

let graine = 7;
const hasard = () => { graine = (graine * 16807) % 2147483647; return graine / 2147483647; };
const entre = (a, b) => a + Math.floor(hasard() * (b - a + 1));
const ms = (jour, h) => Date.parse(`${jour}T${h}:00+01:00`);

function series(e, semaine, combien) {
  if (e.chk) return [{ done: true }];
  const kg = (e.kg || 0) + (e.kg ? semaine * (e.kg >= 20 ? 2.5 : 1) : 0);
  return Array.from({ length: combien ?? e.s }, (_, k) => ({ kg, reps: Math.max(e.lo - 1, e.hi - k - entre(0, 2)), done: true }));
}
function seance(jour, cle, o = {}) {
  const sets = {}, swap = o.swap || {};
  for (const brut of P[cle].ex) {
    if (!brut.id) continue;
    const e = brut.alt && swap[brut.id] ? { ...brut, ...brut.alt } : brut;
    const n = o.partiel ? o.partiel[e.id] : undefined;
    if (o.partiel && n === undefined) continue;
    sets[e.id] = series(e, o.semaine || 0, n);
  }
  const start = o.start ?? ms(jour, "18:05");
  const doc = { date: jour, session: cle, start, sets, notes: o.notes || "", swap };
  if (!o.partiel) Object.assign(doc, { end: start + DUREE_SEANCE_MIN * MS_MINUTE, done: true });
  return doc;
}
function ecrire(jeu, collection, id, doc) {
  mkdirSync(join(RACINE, jeu, collection), { recursive: true });
  writeFileSync(join(RACINE, jeu, collection, id + ".json"), JSON.stringify(doc, null, 1));
}

function jeuNormal() {
  const passees = [["2026-11-23", "jambes", 0], ["2026-11-26", "bras", 0, { latp: true }], ["2026-11-28", "dospecs", 0],
    ["2026-11-30", "jambes", 1], ["2026-12-03", "bras", 1], ["2026-12-05", "dospecs", 1, { tv: true }], ["2026-12-08", "jambes", 2]];
  for (const [jour, cle, semaine, swap] of passees) ecrire("normal", "logs", `${jour}_${cle}`, seance(jour, cle, { semaine, swap, notes: jour === "2026-12-05" ? "Poulie prise, tractions assistées. Épaule droite un peu raide." : "" }));
  const partiel = { warm: 1, dev: 4, row1: 3, incl: 1, nuque: 1 };
  ecrire("normal", "logs", `${AUJOURDHUI}_bras`, seance(AUJOURDHUI, "bras", { semaine: 2, partiel, start: Date.parse(HEURE) - 35 * MS_MINUTE }));
  ecrire("normal", "plan", "main", { days: { 1: "jambes", 4: "bras", 6: "dospecs" } });
  ecrire("normal", "settings", "main", { kcal: 2700, prot: 130, bonus: 200, sessions: 3, weight: 64, height: 180, age: 21, arm: 31 });
  const repas = [["Petit-déj", "Flocons d'avoine, lait, banane", 620, 24], ["Midi", "Poulet, riz basmati, haricots verts", 840, 52], ["Collation", "Skyr et amandes", 310, 21]];
  repas.forEach(([slot, name, kcal, prot], i) => ecrire("normal", "meals", `m${i}`, { date: AUJOURDHUI, name, kcal, prot, slot, ts: ms(AUJOURDHUI, `0${8 + i * 3}:00`.slice(-5)) }));
  const normal = (c, id, d) => ecrire("normal", c, id, d);
  repasTypiques(normal, ms, joursAvant(AUJOURDHUI, JOURS_REPAS));
  stockTypique(normal);
  pesees(normal, ms, joursAvant(AUJOURDHUI, JOURS_PESEES), POIDS_DEPART);
  seancesTypiques(normal);
}

function jeuVolume() {
  const cles = ["jambes", "bras", "dospecs"];
  let jour = Date.parse("2024-08-01T12:00:00Z");
  for (let i = 0; i < SEANCES_VOLUME; i++) {
    const d = new Date(jour).toISOString().slice(0, 10), cle = cles[i % cles.length];
    ecrire("volume", "logs", `${d}_${cle}`, seance(d, cle, { semaine: Math.floor(i / 9) % 6, notes: i % 7 ? "" : "Séance longue, beaucoup d'attente aux poulies ; noté pour ne pas l'oublier la semaine prochaine." }));
    jour += entre(2, 3) * 86400000;
  }
  ecrire("volume", "plan", "main", { days: { 1: "jambes", 4: "bras", 6: "dospecs" } });
  ecrire("volume", "settings", "main", { kcal: 2700, prot: 130, bonus: 200, sessions: 3, weight: 64, height: 180, age: 21, arm: 31 });
  const volume = (c, id, d) => ecrire("volume", c, id, d);
  repasTypiques(volume, ms, joursAvant(AUJOURDHUI, JOURS_REPAS_VOLUME));
  stockTypique(volume, STOCK_VOLUME);
  pesees(volume, ms, joursAvant(AUJOURDHUI, JOURS_PESEES_VOLUME), POIDS_DEPART - 6);
  seancesVolume(volume);
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  rmSync(RACINE, { recursive: true, force: true });
  jeuNormal();
  jeuVolume();
  mkdirSync(join(RACINE, "vide"), { recursive: true });
  seanceUnique((c, id, d) => ecrire("une", c, id, d));
  console.log("Données du banc écrites dans banc/donnees (normal, volume, vide, une)");
}
