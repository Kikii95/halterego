// Coquille : état de la synchronisation, bande d'état permanente (séance du jour, kcal restantes), annonce annulable.
const ETATS_SYNCHRO = {
  attente: "lecture…",
  lent: "connexion aux données…",
  connexion: "connexion…",
  synchro: "synchronisé",
  local: "sur cet appareil",
};

function rendreSynchro() {
  const attente = seancesEnAttente();
  const texte = D.etat === "synchro" && attente ? `envoi de ${pluriel(attente, "séance", "séances")}…` : ETATS_SYNCHRO[D.etat] || "";
  const s = $("synchro");
  s.textContent = texte;
  s.dataset.etat = D.etat;
  s.title = D.etat === "local" ? "Pas de base : tout reste enregistré sur cet appareil." : "";
  $("statut").textContent = D.erreur;
}

function resumeSeanceDuJour() {
  const jour = aujourdHui(), liste = actifs().liste;
  const duJour = Object.entries(D.logs).filter(([, l]) => l && l.date === jour);
  const faite = duJour.find(([, l]) => l.done);
  if (faite) return { mot: "faite", signe: "rond", ton: "signal", texte: nomProgramme(faite[1].session, liste) };
  if (duJour.length) {
    const [, l] = duJour[0], p = liste.find(x => x.cle === l.session);
    const pr = p ? progression(etapes(p, l.swap || {}), l) : null;
    return { mot: "en cours", signe: "anneau", ton: "signal", texte: nomProgramme(l.session, liste), compte: pr ? `${pr.faites} sur ${pr.total}` : "" };
  }
  const prevu = D.plan.days && D.plan.days[jourSemaine(jour)];
  if (prevu) return { mot: "prévue", signe: "anneau", texte: nomProgramme(prevu, liste) };
  const suite = prochaineSeance(jour, D.logs, D.plan);
  const quand = suite ? (suite.dans === 1 ? "demain" : dateMidi(suite.jour).toLocaleDateString("fr-FR", { weekday: "long", timeZone: "UTC" })) : "";
  return { mot: "repos", signe: "trait", texte: suite ? `prochaine ${quand}` : "aucune séance prévue" };
}

function rendreBande() {
  const r = enAttente("logs") ? { mot: "lecture", signe: "anneau", texte: "" } : resumeSeanceDuJour();
  const seance = $("bande-seance");
  seance.classList.toggle("bande__seance--compte", !!r.compte);
  const compte = el("span", "bande__compte chiffre", r.compte || "");
  vider(seance, pastille(r.mot, r.signe, r.ton), el("span", "bande__texte", r.texte), r.compte ? compte : null);
  if (enAttente("meals") || enAttente("settings")) { $("bande-kcal").textContent = "–"; delete $("bande-kcal").dataset.valeur; return; }
  const jour = aujourdHui();
  const objectif = objectifDuJour(D.S, jour, { aujourdHui: jour, logs: D.logs, plan: D.plan });
  const mange = totauxJour(D.meals, jour);
  const reste = Math.round(objectif.kcal - mange.kcal);
  $("bande-kcal-mot").textContent = reste >= 0 ? "reste" : "dépassé de";
  rouler($("bande-kcal"), Math.abs(reste), n => nombre(Math.round(n)));
  $("bande-nutrition").setAttribute("aria-label", `${reste >= 0 ? "Reste" : "Dépassé de"} ${nombre(Math.abs(reste))} kcal aujourd'hui : ouvrir la nutrition`);
  seance.setAttribute("aria-label", `Séance du jour : ${r.mot}, ${r.texte}${r.compte ? ", " + r.compte + " séries" : ""}. Ouvrir la séance`);
}

const ANNONCE = { minuteur: 0, annuler: null, retabli: "" };
function annoncer(texte, annuler, duree, retabli = "Séance rétablie.") {
  clearTimeout(ANNONCE.minuteur);
  ANNONCE.annuler = annuler;
  ANNONCE.retabli = retabli;
  $("annonce-texte").textContent = texte;
  $("annonce-annuler").hidden = !annuler;
  $("annonce").hidden = false;
  ANNONCE.minuteur = setTimeout(fermerAnnonce, duree);
}
function fermerAnnonce() {
  clearTimeout(ANNONCE.minuteur);
  ANNONCE.annuler = null;
  $("annonce").hidden = true;
}
function brancherCoquille() {
  $("annonce-annuler").addEventListener("click", async () => {
    const annuler = ANNONCE.annuler, retabli = ANNONCE.retabli;
    fermerAnnonce();
    if (annuler) { await annuler(); annoncer(retabli, null, DUREE_ANNULER_MS / 2); }
  });
}
