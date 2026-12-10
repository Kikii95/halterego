// Démarrage : cache d'abord (la salle est sans réseau), rendu immédiat, puis la base ; la vue d'ouverture suit le contexte.
const DUREE_ENTREE_MS = 1600;
let premiereLecture = true;

function rendreTout() {
  rendreSynchro();
  rendreBande();
  if (RENDUS_VUES[ROUTE.vue]) RENDUS_VUES[ROUTE.vue]();
}

function surDonnees(quoi) {
  if (quoi === "etat") { rendreSynchro(); if (ROUTE.vue === "seance") demanderRenduSeance(); return; }
  if (quoi === "logs" && premiereLecture && D.recues.has("logs")) {
    premiereLecture = false;
    if (!D.logs[idSeance()] && !UI.choisie) choisirJour(UI.jour);
  }
  rendreSynchro();
  rendreBande();
  if (ROUTE.vue === "seance") demanderRenduSeance();
  else if (RENDUS_VUES[ROUTE.vue]) RENDUS_VUES[ROUTE.vue]();
}

function demarrer() {
  lireCache();
  choisirJour(aujourdHui());
  document.querySelectorAll("[data-picto]").forEach(s => s.replaceWith(picto(s.dataset.picto)));
  construireAnneau();
  brancherCoquille();
  brancherSeance();
  inscrireVue("seance", rendreSeance);
  inscrireVueProtegee("nutrition", rendreNutrition);
  inscrireVueProtegee("suivi", rendreSuivi);
  inscrireVueProtegee("reglages", rendreReglages);
  inscrireVueProtegee("reperes", rendreReperes);
  suivrePointeur();
  demarrerRouteur(vueOuverture(aujourdHui(), D.logs, D.plan));
  rendreTout();
  const enCours = seanceCourante() && !seanceCourante().done && document.querySelector(".valider--suivante");
  if (ROUTE.vue === "seance" && enCours && !LARGE.matches) $("carte-" + vueSeance().courante.cle)?.scrollIntoView({ block: "start" });
  document.body.classList.add("ouverture");
  setTimeout(() => { UI.entree = false; document.body.classList.remove("ouverture"); }, DUREE_ENTREE_MS);
  surChangement(surDonnees);
  brancherBase();
}

demarrer();
