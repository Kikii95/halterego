// Calculs purs de la nutrition et du poids : objectif du jour, totaux, maintenance, tendance des pesées, repas récents.
// Les documents arrivent à plat ({id, ...champs}), comme dans le cache `carnet-muscu-v1`.
import { jourSemaine, ecartJours, decaler, JOURS_SEMAINE } from "./calculs.js";

export const OBJECTIF_DEFAUT = { kcal: 2700, prot: 130 };
export const FACTEUR_ACTIVITE = 1.45;
const ARRONDI_MAINTENANCE = 10;
const MIFFLIN = { poids: 10, taille: 6.25, age: 5, homme: 5 };
const PESEES_MIN = 3;
const REPERE = { bas: 0.5, haut: 1, monter: 200, baisser: 150 };
const RECENTS_MAX = 8;
const POUR_CENT_GRAMMES = 100;

export function nombreOuNull(v) {
  if (v == null || v === "") return null;
  const n = typeof v === "number" ? v : Number(String(v).trim().replace(/\s/g, "").replace(",", "."));
  return Number.isFinite(n) ? n : null;
}
export const arrondi = (n, dec = 0) => { const f = 10 ** dec; return Math.round(n * f) / f; };

/** Séance faite ce jour-là, ou prévue si le jour n'est pas passé : le bonus s'ajoute à l'objectif. */
export function jourDeSeance(jour, aujourdHui, logs, plan) {
  if (Object.values(logs || {}).some(l => l && l.date === jour)) return true;
  return jour >= aujourdHui && !!(plan && plan.days && plan.days[jourSemaine(jour)]);
}

export function objectifDuJour(S, jour, contexte) {
  const base = nombreOuNull(S && S.kcal) || OBJECTIF_DEFAUT.kcal;
  const seance = jourDeSeance(jour, contexte.aujourdHui, contexte.logs, contexte.plan);
  const bonus = seance ? nombreOuNull(S && S.bonus) || 0 : 0;
  return { kcal: base + bonus, base, bonus, seance, prot: nombreOuNull(S && S.prot) || OBJECTIF_DEFAUT.prot };
}

export function totauxJour(meals, jour) {
  return (meals || []).filter(m => m && m.date === jour).reduce((t, m) => ({
    kcal: t.kcal + (nombreOuNull(m.kcal) || 0), prot: t.prot + (nombreOuNull(m.prot) || 0), n: t.n + 1,
  }), { kcal: 0, prot: 0, n: 0 });
}

/** Mifflin-St Jeor × 1,45, arrondie à 10 ; dit ce qui manque quand un champ est vide. */
export function maintenance(S) {
  const r = { weight: nombreOuNull(S.weight), height: nombreOuNull(S.height), age: nombreOuNull(S.age) };
  const manquants = [["weight", "poids"], ["height", "taille"], ["age", "âge"]].filter(([c]) => r[c] == null).map(([, nom]) => nom);
  if (manquants.length) return { manquants };
  const base = MIFFLIN.poids * r.weight + MIFFLIN.taille * r.height - MIFFLIN.age * r.age + MIFFLIN.homme;
  return { base, valeur: Math.round((base * FACTEUR_ACTIVITE) / ARRONDI_MAINTENANCE) * ARRONDI_MAINTENANCE, manquants: [] };
}

function repere(ecart) {
  if (ecart < REPERE.bas) return { sens: 1, delta: REPERE.monter, texte: `monter l'objectif de ${REPERE.monter} kcal` };
  if (ecart > REPERE.haut) return { sens: -1, delta: -REPERE.baisser, texte: `baisser l'objectif de ${REPERE.baisser} kcal` };
  return { sens: 0, delta: 0, texte: "ne rien toucher" };
}

/** Moyenne sur 7 jours, écart avec les 7 précédents, repère du coach seulement avec 3 pesées de chaque côté. */
export function tendancePoids(weights, aujourdHui) {
  const pesees = (weights || []).filter(p => p && p.date && nombreOuNull(p.kg) > 0);
  const dans = (de, a) => pesees.filter(p => { const e = ecartJours(p.date, aujourdHui); return e >= de && e <= a; });
  const recente = dans(0, JOURS_SEMAINE - 1), precedente = dans(JOURS_SEMAINE, 2 * JOURS_SEMAINE - 1);
  const moy = l => (l.length ? l.reduce((s, p) => s + nombreOuNull(p.kg), 0) / l.length : null);
  const moy7 = moy(recente), moyPrec = moy(precedente);
  const assez = recente.length >= PESEES_MIN && precedente.length >= PESEES_MIN;
  const ecart = moy7 != null && moyPrec != null ? moy7 - moyPrec : null;
  return {
    moy7, moyPrec, ecart, assez, repere: assez ? repere(ecart) : null,
    manqueRecente: Math.max(0, PESEES_MIN - recente.length), manquePrecedente: Math.max(0, PESEES_MIN - precedente.length),
  };
}

/** Noms de repas distincts, les plus fréquents d'abord : l'ajout rapide. */
export function repasRecents(meals) {
  const parNom = new Map();
  for (const r of meals || []) {
    const nom = typeof r.name === "string" ? r.name.trim() : "";
    if (!nom) continue;
    const cle = nom.toLocaleLowerCase("fr"), deja = parNom.get(cle);
    if (!deja) parNom.set(cle, { ...r, name: nom, fois: 1 });
    else if ((r.ts || 0) > (deja.ts || 0)) parNom.set(cle, { ...r, name: nom, fois: deja.fois + 1 });
    else deja.fois++;
  }
  return [...parNom.values()].sort((a, b) => b.fois - a.fois || (b.ts || 0) - (a.ts || 0)).slice(0, RECENTS_MAX);
}

/** Produit du stock → repas : grammes (ou unités si `unit`) → kcal et protéines. */
export function macrosPour(produit, quantite) {
  const q = nombreOuNull(quantite), kcal = nombreOuNull(produit.kcal);
  if (q == null || q <= 0 || kcal == null) return null;
  const facteur = produit.unit ? q : q / POUR_CENT_GRAMMES;
  return { kcal: Math.round(kcal * facteur), prot: arrondi((nombreOuNull(produit.prot) || 0) * facteur, 1) };
}

export const CRENEAUX = ["Petit-déj", "Midi", "Collation", "Soir"];
export const CATEGORIES = ["Protéines", "Féculents", "Fruits & légumes", "Produits laitiers", "Épicerie", "Snacks & boissons"];
export const CATEGORIE_DEFAUT = "Épicerie";
const LIMITES_CRENEAUX = [[10.5, "Petit-déj"], [15, "Midi"], [18, "Collation"]];
const MINUTES_HEURE = 60;
const DECIMALES_PROT = 1;

/** Créneau proposé selon l'heure de Paris (heure décimale) : le geste le plus probable d'abord. */
export function creneauDeLHeure(heure) {
  const trouve = LIMITES_CRENEAUX.find(([fin]) => heure < fin);
  return trouve ? trouve[1] : "Soir";
}
export const heureDecimale = (h, m) => h + m / MINUTES_HEURE;

const rangCreneau = s => { const i = CRENEAUX.indexOf(s); return i < 0 ? CRENEAUX.length : i; };
export function repasDuJour(meals, jour) {
  return (meals || []).filter(m => m && m.date === jour).sort((a, b) => rangCreneau(a.slot) - rangCreneau(b.slot) || (a.ts || 0) - (b.ts || 0));
}

/** Les quatre créneaux dans l'ordre ; un créneau écrit par un autre auteur et inconnu suit, sous son propre nom. */
export function parCreneau(meals, jour) {
  const liste = repasDuJour(meals, jour), groupes = new Map(CRENEAUX.map(c => [c, []]));
  for (const r of liste) { const c = typeof r.slot === "string" && r.slot ? r.slot : "Sans créneau"; if (!groupes.has(c)) groupes.set(c, []); groupes.get(c).push(r); }
  return [...groupes].map(([slot, repas]) => ({ slot, repas, kcal: repas.reduce((t, r) => t + (nombreOuNull(r.kcal) || 0), 0) }));
}

/** Les n derniers jours (aujourd'hui compris, du plus ancien au plus récent) : totaux et objectif de chacun. */
export function joursSuivis(meals, n, contexte) {
  return Array.from({ length: n }, (_, i) => {
    const jour = decaler(contexte.aujourdHui, i - n + 1), t = totauxJour(meals, jour);
    return { jour, ...t, objectif: objectifDuJour(contexte.S, jour, contexte).kcal };
  });
}
export function moyennes(jours) {
  const suivis = jours.filter(j => j.n > 0);
  const moy = c => (suivis.length ? suivis.reduce((s, j) => s + j[c], 0) / suivis.length : null);
  return { kcal: moy("kcal"), prot: moy("prot"), suivis: suivis.length, sur: jours.length };
}

/** Jours notés avant `avant`, du plus récent au plus ancien, regroupés par mois (l'historique replié). */
export function moisDeRepas(meals, avant) {
  const parJour = new Map();
  for (const m of meals || []) {
    if (!m || typeof m.date !== "string" || m.date >= avant) continue;
    const t = parJour.get(m.date) || { jour: m.date, kcal: 0, prot: 0, n: 0 };
    t.kcal += nombreOuNull(m.kcal) || 0; t.prot += nombreOuNull(m.prot) || 0; t.n++;
    parJour.set(m.date, t);
  }
  const mois = new Map();
  for (const j of [...parJour.values()].sort((a, b) => b.jour.localeCompare(a.jour))) {
    const cle = j.jour.slice(0, 7);
    if (!mois.has(cle)) mois.set(cle, []);
    mois.get(cle).push(j);
  }
  return [...mois].map(([cle, jours]) => ({ mois: cle, jours }));
}

/** « Copier hier » : les repas de la veille, mêmes champs, datés du jour affiché ; un horodatage par repas. */
export function copiesDeVeille(meals, de, vers, ts) {
  return repasDuJour(meals, de).map((r, i) => ({
    id: "m" + (ts + i),
    data: { date: vers, name: String(r.name || ""), kcal: nombreOuNull(r.kcal) || 0, prot: nombreOuNull(r.prot) || 0, slot: r.slot, ts: ts + i },
  }));
}

/** Un produit du stock devient un repas : grammes (ou unités) → kcal et protéines. */
export function repasDepuisStock(produit, quantite, contexte) {
  const m = macrosPour(produit, quantite);
  if (!m) return null;
  const q = nombreOuNull(quantite), mesure = produit.unit ? `${String(q).replace(".", ",")} ${produit.unit}` : `${String(q).replace(".", ",")} g`;
  return { date: contexte.jour, name: `${produit.name} · ${mesure}`, kcal: m.kcal, prot: m.prot, slot: contexte.slot, ts: contexte.ts };
}

export const sansAccents = t => String(t || "").normalize("NFD").replace(/\p{Diacritic}/gu, "").toLocaleLowerCase("fr");

/** Le stock par catégorie (ordre d'origine, absent = Épicerie), trié par nom, filtré par une recherche sans accents. */
export function stockParCategorie(stock, recherche) {
  const q = sansAccents(recherche).trim();
  const lisibles = (stock || []).filter(s => s && typeof s.name === "string" && (!q || sansAccents(s.name).includes(q)));
  const cats = [...CATEGORIES, ...new Set(lisibles.map(s => s.cat).filter(c => c && !CATEGORIES.includes(c)))];
  return cats.map(cat => ({
    cat, produits: lisibles.filter(s => (s.cat || CATEGORIE_DEFAUT) === cat).sort((a, b) => a.name.localeCompare(b.name, "fr")),
  })).filter(g => g.produits.length);
}

/** Les trois chiffres de réglage dépliés : maintenance, surplus, protéines par kilo. */
export function cibles(S) {
  const m = maintenance(S || {}), kcal = nombreOuNull(S && S.kcal), prot = nombreOuNull(S && S.prot), poids = nombreOuNull(S && S.weight);
  return {
    maintenance: m, surplus: m.valeur != null && kcal != null ? kcal - m.valeur : null,
    protKg: prot != null && poids ? arrondi(prot / poids, DECIMALES_PROT) : null,
  };
}
