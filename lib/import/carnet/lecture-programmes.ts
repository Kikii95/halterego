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

function positifs<K extends string>(brut: Objet, cles: readonly K[]): Partial<Record<K, number>> {
  const lus: Partial<Record<K, number>> = {};
  for (const c of cles) {
    const n = nombreOuNull(brut[c]);
    if (n !== null && n >= 0) lus[c] = n;
  }
  return lus;
}

function textes<K extends string>(brut: Objet, cles: readonly K[]): Partial<Record<K, string>> {
  const lus: Partial<Record<K, string>> = {};
  for (const c of cles) {
    const t = texteOuNull(brut[c]);
    if (t) lus[c] = t;
  }
  return lus;
}

function altLu(brut: unknown): AltCarnet | null {
  if (!estObjet(brut)) return null;
  const id = identifiant(brut.id);
  if (!id) return null;
  return { id, ...positifs(brut, ["lo", "hi", "kg"]), ...textes(brut, ["tip", "q", "n"]) };
}

function champsExercice(brut: Objet): Omit<ExCarnet, "id" | "n" | "alt"> {
  return {
    ...positifs(brut, ["s", "lo", "hi", "kg", "rest"]),
    ...textes(brut, ["g", "tip", "q", "sub"]),
    ...(brut.unit === "s" ? { unit: "s" as const } : {}),
    ...(brut.chk ? { chk: true } : {}),
    ...(brut.ss === "A" || brut.ss === "B" ? { ss: brut.ss } : {}),
  };
}

// null = élément illisible ; `alt` illisible n'écarte pas l'exercice, la variante seule est perdue (comptée).
function elementLu(brut: unknown, ecarts: Ecarts): ElementCarnet | null {
  if (!estObjet(brut)) return null;
  const zone = texteOuNull(brut.z);
  if (zone) return { z: zone };
  const id = identifiant(brut.id);
  const n = texteOuNull(brut.n);
  if (!id || !n) return null;
  const alt = brut.alt === undefined ? null : altLu(brut.alt);
  if (brut.alt !== undefined && !alt) ecarts.variantesIllisibles += 1;
  return { id, n, ...champsExercice(brut), ...(alt ? { alt } : {}) };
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
