import {
  estObjet,
  identifiant,
  liste,
  nombreOuNull,
  texteOuNull,
  type Objet,
} from "./lecture-base";
import type { AltCarnet, Ecarts, ElementCarnet, ExCarnet, ProgrammeCarnet } from "./types";

// Programmes du carnet (`programmes`, un document {name, ordre, ex[]} par clé). Port tolérant de calculs.js:26-34 :
// un programme est lisible s'il a une clé, un nom et au moins un exercice avec identifiant.

type Champs = Record<string, unknown>;

function posePositif(cible: Champs, cle: string, v: unknown): void {
  const n = nombreOuNull(v);
  if (n !== null && n >= 0) cible[cle] = n;
}

function poseTexte(cible: Champs, cle: string, v: unknown): void {
  const t = texteOuNull(v);
  if (t) cible[cle] = t;
}

function altLu(brut: unknown): AltCarnet | null {
  if (!estObjet(brut)) return null;
  const id = identifiant(brut.id);
  if (!id) return null;
  const alt: Champs = { id };
  for (const c of ["lo", "hi", "kg"]) posePositif(alt, c, brut[c]);
  for (const c of ["tip", "q", "n"]) poseTexte(alt, c, brut[c]);
  return alt as unknown as AltCarnet;
}

function champsExercice(brut: Objet, base: Champs): void {
  for (const c of ["s", "lo", "hi", "kg", "rest"]) posePositif(base, c, brut[c]);
  for (const c of ["g", "tip", "q", "sub"]) poseTexte(base, c, brut[c]);
  if (brut.unit === "s") base.unit = "s";
  if (brut.chk) base.chk = true;
  if (brut.ss === "A" || brut.ss === "B") base.ss = brut.ss;
}

// null = élément illisible ; `alt` illisible n'écarte pas l'exercice, la variante seule est perdue (comptée).
function elementLu(brut: unknown, ecarts: Ecarts): ElementCarnet | null {
  if (!estObjet(brut)) return null;
  const zone = texteOuNull(brut.z);
  if (zone) return { z: zone };
  const id = identifiant(brut.id);
  const n = texteOuNull(brut.n);
  if (!id || !n) return null;
  const ex: Champs = { id, n };
  champsExercice(brut, ex);
  if (brut.alt !== undefined) {
    const alt = altLu(brut.alt);
    if (alt) ex.alt = alt;
    else ecarts.variantesIllisibles += 1;
  }
  return ex as unknown as ExCarnet;
}

const estExercice = (e: ElementCarnet): e is ExCarnet => "id" in e;

function programmeLu(doc: unknown, ecarts: Ecarts): ProgrammeCarnet | null {
  if (!estObjet(doc)) return null;
  const cle = identifiant(doc.id);
  const name = texteOuNull(doc.name);
  if (!cle || !name || !Array.isArray(doc.ex)) return null;
  const ex: ElementCarnet[] = [];
  for (const brut of doc.ex) {
    const e = elementLu(brut, ecarts);
    if (e) ex.push(e);
    else ecarts.creneauxIllisibles += 1;
  }
  if (!ex.some(estExercice)) return null;
  return { cle, name, ordre: nombreOuNull(doc.ordre) ?? 0, ex };
}

export function lireProgrammes(brut: unknown, ecarts: Ecarts): ProgrammeCarnet[] {
  const bruts = liste(brut);
  const lus = bruts
    .map((d) => programmeLu(d, ecarts))
    .filter((p): p is ProgrammeCarnet => p !== null);
  const vus = new Set<string>();
  const gardes = lus.filter((p) => !vus.has(p.cle) && vus.add(p.cle));
  ecarts.collections.programmes += bruts.length - gardes.length;
  return gardes.sort((a, b) => a.ordre - b.ordre || a.cle.localeCompare(b.cle));
}
