import { IMPORT_CARNET_CONVERSION } from "@/core/constants";
import {
  estObjet,
  identifiant,
  jourValide,
  liste,
  nombreOuNull,
  positifOuNull,
  texteOuNull,
  type Objet,
} from "./lecture-base";
import type { Ecarts, LogLu, SerieLue } from "./types";

// Séances (`logs`, un document par jour_clé) et planning (`plan.days`). Port tolérant de calculs.js:23-60 et :153-169.

function serieLue(s: unknown, index: number): SerieLue | "non-validee" | null {
  if (!estObjet(s)) return null;
  if (!s.done) return "non-validee";
  const sansChiffres = !("kg" in s) && !("reps" in s);
  if (sansChiffres) return { index, kg: 0, reps: 0 };
  const kg = "kg" in s ? positifOuNull(s.kg) : 0;
  const reps = positifOuNull(s.reps);
  if (kg === null || reps === null) return null;
  return { index, kg, reps: Math.round(reps) };
}

function lireSeries(brut: unknown, ecarts: Ecarts): SerieLue[] {
  const series: SerieLue[] = [];
  for (const [index, s] of liste(brut).entries()) {
    const lue = serieLue(s, index);
    if (lue === "non-validee") ecarts.seriesNonValidees += 1;
    else if (lue === null) ecarts.seriesIllisibles += 1;
    else series.push(lue);
  }
  return series;
}

function lireSets(brut: unknown, ecarts: Ecarts): LogLu["sets"] {
  if (!estObjet(brut)) return [];
  const sets: LogLu["sets"] = [];
  for (const [exerciceId, valeur] of Object.entries(brut)) {
    const series = lireSeries(valeur, ecarts);
    if (series.length > 0) sets.push({ exerciceId, series });
  }
  return sets;
}

function instantOuNull(v: unknown): number | null {
  const n = nombreOuNull(v);
  return n !== null && n > 0 ? n : null;
}

function varianteNotee(swap: unknown): boolean {
  return estObjet(swap) && Object.values(swap).some(Boolean);
}

function logLu(id: string, doc: Objet, ecarts: Ecarts): LogLu | null {
  const session = texteOuNull(doc.session);
  if (!jourValide(doc.date) || !session) return null;
  const start = instantOuNull(doc.start);
  const fin = instantOuNull(doc.end);
  return {
    id,
    date: doc.date,
    session,
    start,
    end: start !== null && fin !== null && fin > start ? fin : null,
    notes: texteOuNull(doc.notes),
    varianteNotee: varianteNotee(doc.swap),
    sets: lireSets(doc.sets, ecarts),
  };
}

export function lireLogs(brut: unknown, ecarts: Ecarts): LogLu[] {
  if (!estObjet(brut)) return [];
  const logs: LogLu[] = [];
  for (const [cle, doc] of Object.entries(brut)) {
    const lu = estObjet(doc) && identifiant(cle) ? logLu(cle, doc, ecarts) : null;
    if (lu) logs.push(lu);
    else ecarts.collections.logs += 1;
  }
  return logs.sort((a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id));
}

const { DIMANCHE_CARNET: PREMIER_JOUR_CARNET, SAMEDI_CARNET: DERNIER_JOUR_CARNET } = IMPORT_CARNET_CONVERSION;

// `plan.days` : { jour (0 = dimanche … 6) : clé de programme }. Une entrée illisible est écartée et comptée.
export function lirePlan(brut: unknown, ecarts: Ecarts): Record<number, string> {
  const jours = estObjet(brut) && estObjet(brut.days) ? brut.days : {};
  const plan: Record<number, string> = {};
  for (const [jour, cle] of Object.entries(jours)) {
    const numero = Number(jour);
    const nom = texteOuNull(cle);
    const valide =
      Number.isInteger(numero) &&
      numero >= PREMIER_JOUR_CARNET &&
      numero <= DERNIER_JOUR_CARNET &&
      nom;
    if (valide) plan[numero] = nom;
    else ecarts.collections.plan += 1;
  }
  return plan;
}
