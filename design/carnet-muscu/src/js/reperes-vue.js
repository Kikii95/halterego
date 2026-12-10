// Vue Repères : deux volets choisis en tête de vue, « Études » (#reperes et les ancres du dossier) et « Séances à
// proposer » (#seances). Le volet suit l'ancre : un lien partagé ouvre le bon volet, le retour arrière aussi.
const VOLETS_REPERES = [["etudes", "Études", "#reperes"], ["seances", "Séances à proposer", "#seances"]];

const voletActif = () => (ROUTE.ancre === "seances" ? "seances" : "etudes");

function choisirVolet(volet) {
  const cible = VOLETS_REPERES.find(([v]) => v === volet)[2];
  UIP.statut = null;
  if (location.hash !== cible) location.hash = cible;
  else rendreReperes();
  $("reperes-volet-" + volet)?.focus({ preventScroll: true });
}

function selecteurVolets(actif) {
  const groupe = el("div", "choix volets");
  groupe.setAttribute("role", "group");
  groupe.setAttribute("aria-label", "Volet de Repères");
  for (const [volet, libelle] of VOLETS_REPERES) {
    const b = bouton("reperes-volet-" + volet, "choix__bouton volets__bouton", libelle);
    b.setAttribute("aria-pressed", String(volet === actif));
    b.addEventListener("click", () => choisirVolet(volet));
    groupe.append(b);
  }
  return groupe;
}

function enteteReperes(actif) {
  const tete = el("header", "entete-ecran entete-reperes");
  const h1 = el("h1", "titre-ecran", "Repères");
  h1.id = "reperes-titre";
  const sous = actif === "seances" ? "Les séances que tu proposes à d'autres, à copier ou à télécharger en PDF." : "Ce que disent les études, et la règle des fourchettes.";
  tete.append(h1, el("p", "entete-ecran__sous", sous), selecteurVolets(actif));
  return tete;
}

function squeletteSeances() {
  const boite = el("div", "seances-attente");
  boite.setAttribute("aria-label", "Lecture des séances…");
  boite.append(...["squelette--ligne", "squelette--ligne", "squelette--ligne"].map(c => { const b = el("div", "squelette " + c); b.setAttribute("aria-hidden", "true"); return b; }));
  return boite;
}

LARGE.addEventListener("change", () => { if (ROUTE.vue === "reperes") rendreReperes(); });

function rendreReperes() {
  const actif = voletActif(), hote = $("vue-reperes"), attente = actif === "seances" && enAttente("seances_externes");
  garderFocus(() => {
    hote.setAttribute("aria-busy", String(attente));
    const corps = actif === "etudes" ? voletEtudes() : attente ? squeletteSeances() : voletSeances();
    vider(hote, enteteReperes(actif), corps);
  });
}
