// Routeur d'ancres : #seance, #nutrition, #suivi, #reperes, #reglages ; les ancres du dossier Science et #seances
// (volet « Séances à proposer ») ouvrent Repères. La vue lit ROUTE.ancre pour choisir son volet.
const VUES = ["seance", "nutrition", "suivi", "reperes", "reglages"];
const ANCRES_REPERES = ["surplus", "prot", "volume", "freq", "echec", "charge", "tempo", "repos", "superset", "sources", "regle", "seances"];
const ROUTE = { vue: null, ancre: null };
const RENDUS_VUES = {};

/** Une vue s'inscrit ici : son rendu est appelé à chaque ouverture et à chaque changement de données. */
function inscrireVue(vue, rendu) { RENDUS_VUES[vue] = rendu; }

function lireAncre() {
  const h = decodeURIComponent(location.hash.slice(1));
  if (VUES.includes(h)) return { vue: h, ancre: null };
  if (ANCRES_REPERES.includes(h)) return { vue: "reperes", ancre: h };
  return null;
}

function montrer(vue, ancre) {
  const change = ROUTE.vue !== vue;
  ROUTE.vue = vue;
  ROUTE.ancre = ancre || null;
  document.querySelectorAll("[data-vue]").forEach(s => { s.hidden = s.dataset.vue !== vue; });
  document.querySelectorAll("[data-lien-vue]").forEach(a => {
    if (a.dataset.lienVue === vue) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
  });
  if (RENDUS_VUES[vue]) RENDUS_VUES[vue]();
  const cible = ancre && document.getElementById(ancre);
  if (cible) cible.scrollIntoView({ block: "start" });
  else if (change) window.scrollTo({ top: 0 });
}

function demarrerRouteur(vueParDefaut) {
  addEventListener("hashchange", () => { const r = lireAncre(); if (r) montrer(r.vue, r.ancre); });
  const r = lireAncre();
  montrer(r ? r.vue : vueParDefaut, r && r.ancre);
}
