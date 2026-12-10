// Calculs purs de la séance et de la semaine : aucun DOM, aucune horloge (le jour est toujours passé en paramètre).
import { PROGRAMMES_EMBARQUES, ANCIENS_EXERCICES } from "./programmes.js";

export const MS_JOUR = 86400000;
export const JOURS_SEMAINE = 7;
export const REPOS_FIN_EXERCICE_S = 90;
export const DIVISEUR_EPLEY = 30;
export const FUSEAU = "Europe/Paris";
const MIDI_UTC = "T12:00:00Z";
const JOUR_ISO = /^\d{4}-\d{2}-\d{2}$/;
const NOMBRE_SEUL = /^\d+(\.\d+)?$/;
const FORMAT_JOUR = new Intl.DateTimeFormat("en-CA", { timeZone: FUSEAU, year: "numeric", month: "2-digit", day: "2-digit" });
const DECALAGE_LUNDI = 6;

export const jourDe = ms => FORMAT_JOUR.format(new Date(ms));
export const dateMidi = jour => new Date(jour + MIDI_UTC);
export const decaler = (jour, n) => new Date(dateMidi(jour).getTime() + n * MS_JOUR).toISOString().slice(0, 10);
export const jourSemaine = jour => dateMidi(jour).getUTCDay();
export const ecartJours = (a, b) => Math.round((dateMidi(b) - dateMidi(a)) / MS_JOUR);
export const jourValide = j => typeof j === "string" && JOUR_ISO.test(j) && dateMidi(j).toISOString().slice(0, 10) === j;
export const lundiDe = jour => decaler(jour, -((jourSemaine(jour) + DECALAGE_LUNDI) % JOURS_SEMAINE));

export const seriesFaites = a => (Array.isArray(a) ? a : []).filter(s => s && s.done);
export const cibleSeries = e => (e.chk ? 1 : Number(e.s) || 1);

/** Programmes qui font foi : la base dès qu'elle a un document lisible, sinon les trois embarqués. */
export function programmesActifs(docs) {
  const lisibles = (docs || []).filter(d => d && typeof d.id === "string" && typeof d.name === "string" && Array.isArray(d.ex) && d.ex.some(e => e && e.id));
  if (!lisibles.length) {
    return { source: "embarques", liste: Object.entries(PROGRAMMES_EMBARQUES).map(([cle, p]) => ({ cle, ...p })).sort((a, b) => a.ordre - b.ordre) };
  }
  const liste = lisibles.map(d => ({ cle: d.id, name: d.name, ordre: Number(d.ordre) || 0, ex: d.ex }));
  return { source: "base", liste: liste.sort((a, b) => a.ordre - b.ordre) };
}

export function variante(e) {
  const v = { ...e, ...e.alt };
  delete v.alt;
  return v;
}
export const effectif = (e, swap) => (e && e.alt && swap && swap[e.id] ? variante(e) : e);

/** Tous les exercices connus, par identifiant : programmes actifs, embarqués, variantes et anciens (l'historique en a besoin). */
export function catalogue(liste) {
  const tous = {};
  const ajouter = e => { if (e && e.id && !tous[e.id]) tous[e.id] = e; };
  const programmes = [...liste, ...Object.values(PROGRAMMES_EMBARQUES)];
  programmes.forEach(p => p.ex.forEach(ajouter));
  programmes.forEach(p => p.ex.filter(e => e.alt).forEach(e => ajouter(variante(e))));
  ANCIENS_EXERCICES.forEach(ajouter);
  return tous;
}

export function nomProgramme(cle, liste) {
  const p = liste.find(x => x.cle === cle) || PROGRAMMES_EMBARQUES[cle];
  return p ? p.name : cle || "Séance";
}
export const nomCourt = nom => String(nom).split("·").pop().trim();

/** Étapes d'une séance : un exercice, ou un superset (A puis B) tenu ensemble. Les zones suivent l'étape. */
export function etapes(programme, swap) {
  const res = [];
  let zone = "", n = 0;
  for (const brut of programme.ex) {
    if (brut.z) { zone = brut.z; continue; }
    if (!brut.id) continue;
    const e = effectif(brut, swap);
    const item = { e, base: brut, n: e.chk ? 0 : ++n };
    const prec = res[res.length - 1];
    if (brut.ss === "B" && prec && prec.superset) prec.items.push(item);
    else res.push({ cle: brut.id, zone, superset: brut.ss === "A", items: [item] });
  }
  return res.map((et, i) => ({ ...et, nouvelleZone: i === 0 || res[i - 1].zone !== et.zone }));
}

export function faitesDe(e, log) {
  const sets = (log && log.sets) || {};
  return Math.min(seriesFaites(sets[e.id]).length, cibleSeries(e));
}
export const etapeFinie = (et, log) => et.items.every(it => faitesDe(it.e, log) >= cibleSeries(it.e));

/** L'étape dépliée : celle que l'utilisateur a choisie, sinon la première non finie, sinon aucune. */
export function etapeCourante(liste, log, choisie) {
  const voulue = choisie && liste.find(et => et.cle === choisie);
  if (voulue) return voulue;
  return liste.find(et => !etapeFinie(et, log)) || null;
}

export function progression(liste, log) {
  let faites = 0, total = 0;
  for (const et of liste) for (const it of et.items) { total += cibleSeries(it.e); faites += faitesDe(it.e, log); }
  return { faites, total, part: total ? faites / total : 0 };
}

export const logsTries = logs => Object.entries(logs || {}).filter(([, l]) => l && jourValide(l.date)).sort((a, b) => b[1].date.localeCompare(a[1].date));

/** La dernière séance (autre que la courante, pas après le jour affiché) où l'exercice a une série validée. */
export function derniereFois(logs, exId, jour, idCourant) {
  for (const [id, l] of logsTries(logs)) {
    if (id === idCourant || l.date > jour) continue;
    if (seriesFaites(l.sets && l.sets[exId]).length) return { id, log: l, series: seriesFaites(l.sets[exId]) };
  }
  return null;
}

const virgule = n => String(n).replace(".", ",");
export function resumeSeries(e, arr) {
  const d = seriesFaites(arr);
  if (!d.length) return "";
  if (e.chk) return "fait";
  const u = e.unit === "s" ? " s" : "";
  const charges = [...new Set(d.map(s => +s.kg || 0))];
  if (charges.length === 1) return (charges[0] ? virgule(charges[0]) + " kg · " : "") + d.map(s => s.reps).join("-") + u;
  return d.map(s => virgule(s.kg) + " kg × " + s.reps + u).join(" · ");
}

export function conseil(e, arr) {
  const r = seriesFaites(arr).map(s => +s.reps);
  if (!r.length) return null;
  if (r.length >= e.s && r.every(x => x >= e.hi)) return { ton: "monter", texte: "Monte la charge" };
  if (r.some(x => x < e.lo)) return { ton: "sous", texte: "Sous la fourchette : même charge, ou un cran en dessous" };
  return { ton: "garder", texte: "Garde la charge, gratte des reps" };
}

/** Reps retenues à la validation : la saisie, sinon l'indice s'il est un nombre (celles de la dernière fois). */
export function repsRetenues(saisie, indice) {
  if (saisie !== "" && saisie != null && Number.isFinite(+saisie)) return +saisie;
  return NOMBRE_SEUL.test(String(indice || "")) ? +indice : null;
}

/** Repos après une série validée : 0 dans un superset, au moins 90 s après la dernière série d'un exercice. */
export function reposApres(e, faites) {
  if (!e.rest) return null;
  const derniere = faites >= e.s;
  return { secondes: derniere ? Math.max(e.rest, REPOS_FIN_EXERCICE_S) : e.rest, libelle: derniere ? "exo suivant" : e.n, derniere };
}

export const forceMax = (kg, reps) => (+kg > 0 ? +kg * (1 + (+reps || 0) / DIVISEUR_EPLEY) : +reps || 0);

export function volume(log) {
  return Object.values((log && log.sets) || {}).reduce((t, a) => t + seriesFaites(a).reduce((s, x) => s + (+x.kg || 0) * (+x.reps || 0), 0), 0);
}

export function choisirProgramme(logs, plan, jour, liste, defaut) {
  const cles = liste.map(p => p.cle);
  const fait = Object.values(logs || {}).find(l => l && l.date === jour && cles.includes(l.session));
  if (fait) return fait.session;
  const prevu = plan && plan.days ? plan.days[jourSemaine(jour)] : "";
  if (cles.includes(prevu)) return prevu;
  return cles.includes(defaut) ? defaut : cles[0];
}

export function etatJour(jour, aujourdHui, seances, prevu) {
  if (seances.some(l => l.done)) return "faite";
  if (seances.length) return jour === aujourdHui ? "en-cours" : "faite";
  if (!prevu) return "repos";
  return jour < aujourdHui ? "manquee" : "prevue";
}

/** Les sept jours de la semaine d'aujourd'hui, du lundi au dimanche, avec leur état et le programme prévu. */
export function semaine(aujourdHui, logs, plan) {
  const lundi = lundiDe(aujourdHui), tous = Object.entries(logs || {});
  return Array.from({ length: JOURS_SEMAINE }, (_, i) => {
    const jour = decaler(lundi, i), dw = jourSemaine(jour);
    const prevu = (plan && plan.days && plan.days[dw]) || "";
    const seances = tous.filter(([, l]) => l && l.date === jour).map(([id, l]) => ({ id, ...l }));
    return { jour, dw, prevu, seances, etat: etatJour(jour, aujourdHui, seances, prevu), estAujourdHui: jour === aujourdHui };
  });
}

export function prochaineSeance(aujourdHui, logs, plan) {
  const faitsLe = new Set(Object.values(logs || {}).map(l => l && l.date));
  for (let i = 0; i <= JOURS_SEMAINE; i++) {
    const jour = decaler(aujourdHui, i), cle = plan && plan.days ? plan.days[jourSemaine(jour)] : "";
    if (cle && !faitsLe.has(jour)) return { jour, cle, dans: i };
  }
  return null;
}

/** Vue d'ouverture : séance prévue ou commencée aujourd'hui et pas terminée → Séance, sinon Nutrition. */
export function vueOuverture(aujourdHui, logs, plan) {
  const duJour = Object.values(logs || {}).filter(l => l && l.date === aujourdHui);
  if (duJour.some(l => l.done)) return "nutrition";
  const prevu = plan && plan.days ? plan.days[jourSemaine(aujourdHui)] : "";
  return prevu || duJour.length ? "seance" : "nutrition";
}
