// Calculs purs du suivi : semaine en cours, séries par muscle, progression par exercice, semaines passées, historique, poids.
import { semaine, seriesFaites, forceMax, volume, logsTries, lundiDe, decaler, ecartJours, resumeSeries, JOURS_SEMAINE } from "./calculs.js";
import { nombreOuNull } from "./calculs-nutrition.js";

export const MUSCLES = ["Pecs", "Dos", "Épaules", "Biceps", "Triceps", "Avant-bras", "Quadriceps", "Ischios / fessiers", "Mollets", "Abdos"];
export const REPERE_SERIES = { bas: 10, haut: 20, echelle: 25 };
const MS_MINUTE = 60000;
const DUREE_MAX_MIN = 300;
const MARGE_COURBE = { part: 0.15, minKg: 0.5 };

export const seriesDe = (sets, cat) => Object.entries(sets || {}).reduce((t, [ex, a]) => t + (cat[ex] && cat[ex].chk ? 0 : seriesFaites(a).length), 0);
export function dureeMinutes(l) {
  const m = l && l.start && l.end ? Math.round((l.end - l.start) / MS_MINUTE) : null;
  return m != null && m > 0 && m < DUREE_MAX_MIN ? m : null;
}

/** Séries validées par muscle sur une liste de séances, lues contre le repère 10 à 20 par semaine. */
export function seriesParMuscle(seances, cat) {
  const compte = {};
  for (const l of seances) for (const [ex, a] of Object.entries(l.sets || {})) {
    const e = cat[ex];
    if (e && e.g && !e.chk) compte[e.g] = (compte[e.g] || 0) + seriesFaites(a).length;
  }
  return MUSCLES.map(muscle => {
    const series = compte[muscle] || 0;
    const zone = series < REPERE_SERIES.bas ? "sous" : series > REPERE_SERIES.haut ? "au-dessus" : "dans";
    return { muscle, series, zone };
  });
}

/** La semaine en cours : séances notées contre les jours prévus, séries, séries par muscle. */
export function bilanSemaine(aujourdHui, logs, plan, cat) {
  const jours = semaine(aujourdHui, logs, plan), seances = jours.flatMap(j => j.seances);
  return {
    jours, faites: seances.length, prevues: jours.filter(j => j.prevu).length,
    series: seances.reduce((t, l) => t + seriesDe(l.sets, cat), 0), muscles: seriesParMuscle(seances, cat),
  };
}

/** Meilleure série d'une séance pour un exercice : la force max estimée la plus haute (charge × (1 + reps / 30)). */
export function meilleureSerie(series) {
  let meilleure = null;
  for (const s of series) { const m = forceMax(s.kg, s.reps); if (!meilleure || m > meilleure.max) meilleure = { kg: +s.kg || 0, reps: +s.reps || 0, max: m }; }
  return meilleure;
}

/** Chaque séance où l'exercice a une série validée, la plus récente d'abord, avec sa force max estimée. */
export function historiqueExercice(logs, exId, e) {
  const points = [];
  for (const [id, l] of logsTries(logs)) {
    const d = seriesFaites(l.sets && l.sets[exId]);
    if (!d.length) continue;
    points.push({ id, date: l.date, texte: resumeSeries(e, d), ...meilleureSerie(d) });
  }
  const max = Math.max(0, ...points.map(p => p.max));
  return points.map((p, i) => ({ ...p, part: max ? p.max / max : 0, record: p.max === max && max > 0, ecart: i + 1 < points.length ? p.max - points[i + 1].max : null }));
}

/** Exercices notés au moins une fois (sauf ceux à cocher), le plus récemment fait d'abord. */
export function exercicesNotes(logs, cat) {
  const vus = new Map();
  for (const [, l] of logsTries(logs)) for (const [ex, a] of Object.entries(l.sets || {})) {
    if (!vus.has(ex) && cat[ex] && !cat[ex].chk && seriesFaites(a).length) vus.set(ex, l.date);
  }
  return [...vus.keys()];
}

/** Les n dernières semaines (la courante d'abord) : séances notées, jours prévus au planning actuel, tonnage. */
export function semainesPassees(aujourdHui, logs, plan, n) {
  const lundi = lundiDe(aujourdHui), prevues = Object.values((plan && plan.days) || {}).filter(Boolean).length;
  const tous = Object.values(logs || {}).filter(l => l && typeof l.date === "string");
  const semaines = Array.from({ length: n }, (_, i) => {
    const debut = decaler(lundi, -i * JOURS_SEMAINE), fin = decaler(debut, JOURS_SEMAINE - 1);
    const dedans = tous.filter(l => l.date >= debut && l.date <= fin);
    return { lundi: debut, seances: dedans.length, prevues, tonnage: dedans.reduce((t, l) => t + volume(l), 0) };
  });
  const max = Math.max(0, ...semaines.map(s => s.tonnage));
  return semaines.map(s => ({ ...s, part: max ? s.tonnage / max : 0 }));
}

/** L'historique des séances par mois, le plus récent d'abord : une ligne compacte par séance. */
export function moisDeSeances(logs, cat) {
  const lignes = logsTries(logs).map(([id, l]) => ({ id, log: l, date: l.date, session: l.session, series: seriesDe(l.sets, cat), minutes: dureeMinutes(l), tonnage: volume(l) }));
  const max = Math.max(0, ...lignes.map(x => x.tonnage));
  const mois = new Map();
  for (const x of lignes) {
    const cle = x.date.slice(0, 7);
    if (!mois.has(cle)) mois.set(cle, []);
    mois.get(cle).push({ ...x, part: max ? x.tonnage / max : 0 });
  }
  return [...mois].map(([cle, seances]) => ({ mois: cle, seances }));
}

/** Courbe du poids sur `jours` jours au plus, de la première pesée à aujourd'hui : chaque pesée, la moyenne glissante
 * sur 7 jours, positions de 0 à 1 (l'aire part du premier point). */
export function courbePoids(weights, aujourdHui, jours) {
  const debut = decaler(aujourdHui, -(jours - 1));
  const pesees = (weights || []).filter(p => p && typeof p.date === "string" && p.date >= debut && p.date <= aujourdHui && nombreOuNull(p.kg) > 0)
    .map(p => ({ date: p.date, kg: nombreOuNull(p.kg) })).sort((a, b) => a.date.localeCompare(b.date));
  if (!pesees.length) return { points: [], min: null, max: null };
  const avec = pesees.map(p => {
    const fenetre = pesees.filter(q => q.date <= p.date && ecartJours(q.date, p.date) < JOURS_SEMAINE);
    return { ...p, moy: fenetre.reduce((s, q) => s + q.kg, 0) / fenetre.length };
  });
  const kgs = avec.flatMap(p => [p.kg, p.moy]), min = Math.min(...kgs), max = Math.max(...kgs), marge = Math.max(MARGE_COURBE.minKg, (max - min) * MARGE_COURBE.part);
  const depart = avec[0].date, etendue = Math.max(1, ecartJours(depart, aujourdHui));
  const bas = min - marge, haut = max + marge, x = d => ecartJours(depart, d) / etendue, y = kg => (haut - kg) / (haut - bas);
  return { points: avec.map(p => ({ ...p, x: x(p.date), y: y(p.kg), ym: y(p.moy) })), min: bas, max: haut, debut: depart };
}
