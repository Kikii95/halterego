// La séance : état d'interface et gestes d'écriture (sans DOM). Comportements d'origine conservés (cahier § 4).
const PROGRAMME_DEFAUT = "bras";
const UI = {
  jour: null, prog: null, swaps: {}, choisie: null, jourOuvert: null, reglage: false,
  brouillons: new Map(), allume: null, entree: true,
};

const aujourdHui = () => jourDe(maintenant());
const actifs = () => programmesActifs(D.programmes);
const programmeCourant = () => actifs().liste.find(p => p.cle === UI.prog) || actifs().liste[0];
const idSeance = () => UI.jour + "_" + UI.prog;
const seanceCourante = () => D.logs[idSeance()] || null;
const cleBrouillon = (exId, k, champ) => `${exId}:${k}:${champ}`;

function swapsCourants() {
  const id = idSeance();
  return UI.swaps[id] || (D.logs[id] && D.logs[id].swap) || {};
}
function creerSeance() {
  const id = idSeance();
  if (!D.logs[id]) D.logs[id] = { date: UI.jour, session: UI.prog, start: maintenant(), sets: {}, notes: "", swap: { ...(UI.swaps[id] || {}) } };
  return D.logs[id];
}

function choisirJour(jour) {
  if (!jourValide(jour)) return;
  UI.jour = jour;
  UI.prog = choisirProgramme(D.logs, D.plan, jour, actifs().liste, UI.prog || PROGRAMME_DEFAUT);
  UI.choisie = null;
}
function choisirProgrammeSeance(cle) {
  if (!actifs().liste.some(p => p.cle === cle)) return;
  UI.prog = cle;
  UI.choisie = null;
}

/** Valider ou dévalider une série. Rend le repos à lancer, ou un refus quand les reps manquent. */
function basculerSerie(e, k, saisie) {
  const log = creerSeance(), arr = (log.sets[e.id] = log.sets[e.id] || []);
  for (let j = 0; j < k; j++) arr[j] = arr[j] || { done: false };
  if (arr[k] && arr[k].done) {
    arr[k] = { ...arr[k], done: false };
    retenirSeance(idSeance());
    return { fait: false };
  }
  if (e.chk) {
    arr[k] = { done: true };
    retenirSeance(idSeance());
    return { fait: true };
  }
  const reps = repsRetenues(saisie.reps, saisie.indice);
  if (reps == null) return { refus: "reps" };
  arr[k] = { kg: +saisie.kg || 0, reps, done: true };
  const suivante = arr[k + 1];
  if (!(suivante && suivante.done)) UI.brouillons.set(cleBrouillon(e.id, k + 1, "kg"), String(saisie.kg));
  UI.brouillons.delete(cleBrouillon(e.id, k, "kg"));
  UI.brouillons.delete(cleBrouillon(e.id, k, "reps"));
  UI.allume = cleBrouillon(e.id, k, "point");
  retenirSeance(idSeance());
  return { fait: true, repos: reposApres(e, seriesFaites(arr).length) };
}

/** Corriger une série déjà validée : la charge ou les reps changent, le reste du document ne bouge pas. */
function corrigerSerie(exId, k, champ, valeur) {
  const log = seanceCourante(), s = log && log.sets[exId] && log.sets[exId][k];
  if (!s || !s.done) { UI.brouillons.set(cleBrouillon(exId, k, champ), valeur); return false; }
  if (champ === "kg") s.kg = +valeur || 0;
  if (champ === "reps" && valeur !== "") s.reps = +valeur;
  retenirSeance(idSeance());
  return true;
}

function basculerVariante(baseId) {
  const id = idSeance(), log = D.logs[id];
  const m = (UI.swaps[id] = UI.swaps[id] || { ...((log && log.swap) || {}) });
  m[baseId] = !m[baseId];
  UI.choisie = baseId;
  if (log) { log.swap = { ...m }; retenirSeance(id); } else prevenir("logs");
}

function noter(texte) {
  creerSeance().notes = texte;
  retenirSeance(idSeance());
}

function terminerSeance() {
  const log = seanceCourante();
  if (!log) return false;
  log.end = maintenant();
  log.done = true;
  retenirSeance(idSeance());
  return true;
}

function planifier(dw, cle) {
  const days = { ...(D.plan.days || {}), [dw]: cle };
  return ecrireDoc("plan", "main", { ...D.plan, days });
}

/** Supprime une séance et rend de quoi l'annuler (le même document, réécrit tel quel). */
function supprimerSeance(id) {
  const doc = D.logs[id] ? copie(D.logs[id]) : null;
  if (!doc) return null;
  supprimerDoc("logs", id);
  return () => ecrireDoc("logs", id, doc);
}

/** Vue pure de la séance affichée : ce que le rendu montre, rien de plus. */
function vueSeance() {
  const liste = actifs().liste, programme = programmeCourant(), log = seanceCourante(), swap = swapsCourants();
  const lesEtapes = etapes(programme, swap);
  const courante = log && log.done && !UI.choisie ? null : etapeCourante(lesEtapes, log, UI.choisie);
  return {
    liste, programme, log, swap, etapes: lesEtapes, courante, id: idSeance(), jour: UI.jour,
    progression: progression(lesEtapes, log), aujourdHui: aujourdHui(), terminee: !!(log && log.done),
    semaine: semaine(aujourdHui(), D.logs, D.plan),
  };
}
