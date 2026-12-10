// Vue Réglages : objectifs et mensurations (`settings/main`), cibles calculées et dépliées, planning de la semaine
// (`plan/main`), état de la synchronisation, « Copier l'export » (presse-papiers, jamais de téléchargement).
const UIR = { statut: null, export: null };
const CHAMPS_REGLAGES = [
  ["kcal", "Calories par jour", "kcal"], ["prot", "Protéines par jour", "g"], ["bonus", "Bonus jour de séance", "kcal"], ["sessions", "Séances par semaine", ""],
  ["weight", "Poids", "kg"], ["height", "Taille", "cm"], ["age", "Âge", "ans"], ["arm", "Tour de bras", "cm"],
];
const OCTETS_KO = 1024;
const ORDRE_JOURS = [1, 2, 3, 4, 5, 6, 0];
const NOMS_JOURS = ["Dimanche", "Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi"];

function lireReglages() {
  const lu = {};
  for (const [cle, libelle] of CHAMPS_REGLAGES) {
    const brut = String(valeurDe("reglage-" + cle)).trim(), n = nombreSaisi(brut);
    if (brut && (n == null || n < 0)) return { refus: `${libelle} : écris un nombre positif.` };
    lu[cle] = n;
  }
  return { data: { ...D.S, ...lu, kcal: lu.kcal || OBJECTIF_DEFAUT.kcal, prot: lu.prot || OBJECTIF_DEFAUT.prot, bonus: lu.bonus ?? 0 } };
}

function panneauObjectifs() {
  const f = el("form", "panneau surface reglages-form");
  f.id = "reglages-form";
  f.noValidate = true;
  f.setAttribute("aria-labelledby", "reglages-objectifs-titre");
  const groupe = (titre, id, cles) => {
    const g = el("fieldset", "reglages-groupe");
    const l = el("legend", "panneau__titre", titre);
    l.id = id;
    const grille = el("div", "reglages-champs");
    grille.append(...CHAMPS_REGLAGES.filter(([c]) => cles.includes(c)).map(([c, libelle, unite]) =>
      champSaisie({ id: "reglage-" + c, libelle: unite ? `${libelle} (${unite})` : libelle, valeur: enSaisie(D.S[c]), mode: "decimal", cls: "champ--nombre" })));
    g.append(l, grille);
    return g;
  };
  const ok = bouton("reglages-enregistrer", "btn btn--inverse btn--large", "Enregistrer les réglages");
  ok.type = "submit";
  const statut = el("p", "statut" + (UIR.statut && UIR.statut.ok ? " statut--ok" : ""), UIR.statut ? UIR.statut.texte : "");
  statut.id = "reglages-statut";
  statut.setAttribute("role", "status");
  f.append(groupe("Objectifs", "reglages-objectifs-titre", ["kcal", "prot", "bonus", "sessions"]), groupe("Mensurations", "reglages-mesures-titre", ["weight", "height", "age", "arm"]), ok, statut);
  f.addEventListener("submit", async e => {
    e.preventDefault();
    const lu = lireReglages();
    if (lu.refus) { UIR.statut = { texte: lu.refus }; rendreReglages(); return; }
    oublier(...CHAMPS_REGLAGES.map(([c]) => "reglage-" + c));
    const fait = await ecrireDoc("settings", "main", lu.data);
    UIR.statut = fait ? { texte: "Réglages enregistrés.", ok: true } : { texte: "Réglages gardés sur cet appareil : la base ne les a pas reçus." };
    rendreReglages();
  });
  return f;
}

function panneauCibles() {
  const c = cibles(D.S), m = c.maintenance, s = el("section", "panneau surface surface--active cibles");
  s.setAttribute("aria-labelledby", "reglages-cibles-titre");
  s.dataset.lueur = "";
  const t = etiquette("Maintenance estimée");
  t.id = "reglages-cibles-titre";
  const grand = el("p", "chiffre-principal");
  grand.append(el("span", "chiffre-principal__valeur", m.valeur != null ? nombre(m.valeur) : "–"), el("span", "unite", "kcal / jour"));
  s.append(t, grand);
  if (m.manquants.length) { s.append(el("p", "astuce", `Note ton ${m.manquants.join(", ")} pour estimer la maintenance.`)); return s; }
  s.append(lecture([["Surplus visé", `${c.surplus >= 0 ? "+" : "−"}${nombre(Math.abs(c.surplus))} kcal`], ["Protéines par kilo", c.protKg != null ? `${nombre(c.protKg, 1)} g/kg` : "–"]]));
  s.append(calculDeplie("reglages-calcul", [
    ["10 × poids + 6,25 × taille − 5 × âge + 5", `10 × ${nombre(D.S.weight, 1)} + 6,25 × ${nombre(D.S.height)} − 5 × ${nombre(D.S.age)} + 5`],
    ["Métabolisme de base", `${nombre(Math.round(m.base))} kcal`, "="], ["× activité (bureau + 3 séances)", nombre(FACTEUR_ACTIVITE, 2), "×"],
    ["Maintenance, arrondie à 10", `${nombre(m.valeur)} kcal`, "="], ["Objectif − maintenance", `${nombre(D.S.kcal)} − ${nombre(m.valeur)}`],
    ["Surplus", `${c.surplus >= 0 ? "+" : "−"}${nombre(Math.abs(c.surplus))} kcal`, "="], ["Protéines ÷ poids", `${nombre(D.S.prot)} ÷ ${nombre(D.S.weight, 1)} = ${nombre(c.protKg, 1)} g/kg`],
  ], "Mifflin-St Jeor (1990) × 1,45. Repère : +0,25 à 0,5 kg par semaine.", rendreReglages));
  return s;
}

function panneauPlanning() {
  const s = el("section", "panneau surface planning");
  s.setAttribute("aria-labelledby", "reglages-planning-titre");
  const t = el("h2", "panneau__titre", "Planning de la semaine");
  t.id = "reglages-planning-titre";
  const options = [["", "Repos"], ...actifs().liste.map(p => [p.cle, nomCourt(p.name)])];
  s.append(t, ...ORDRE_JOURS.map(dw => groupeChoix("reglages-plan-" + dw, NOMS_JOURS[dw], options, (D.plan.days && D.plan.days[dw]) || "", async cle => { await planifier(dw, cle); rendreReglages(); })));
  s.append(el("p", "note-bas", "Le même planning se règle jour par jour depuis la bande de la semaine, dans Séance."));
  return s;
}

function panneauSynchro() {
  const s = el("section", "panneau surface");
  s.setAttribute("aria-labelledby", "reglages-synchro-titre");
  const t = el("h2", "panneau__titre", "Synchronisation");
  t.id = "reglages-synchro-titre";
  const etat = { synchro: ["synchronisé", "rond", "signal"], local: ["sur cet appareil", "losange"], attente: ["lecture…", "anneau"], lent: ["connexion lente", "anneau"], connexion: ["connexion…", "anneau"] }[D.etat] || ["inconnu", "trait"];
  const attente = seancesEnAttente();
  s.append(t, pastille(...etat), lecture([
    ["Séances en attente d'envoi", nombre(attente)], ["Programmes", actifs().source === "base" ? "lus dans la base" : "embarqués dans la page"],
    ["Collections reçues", `${D.recues.size} / ${COLLECTIONS.length}`], ["Copie locale", CLE_CACHE],
  ]));
  s.append(el("p", "astuce", D.etat === "local" ? "Pas de base ici : tout reste enregistré sur cet appareil, rien ne se perd." : "Hors réseau, chaque séance reste sur l'appareil et part au retour de la connexion."));
  if (D.erreur) s.append(el("p", "statut", D.erreur));
  return s;
}

async function copierExport() {
  const texte = JSON.stringify(exporter(), null, 2), e = exporter();
  try {
    await navigator.clipboard.writeText(texte);
    UIR.export = { ok: true, texte: `Export copié : ${pluriel(Object.keys(e.logs).length, "séance", "séances")}, ${pluriel(e.meals.length, "repas", "repas")}, ${pluriel(e.weights.length, "pesée", "pesées")} (${nombre(Math.ceil(texte.length / OCTETS_KO))} Ko).` };
  } catch {
    UIR.export = { texte: "Copie refusée par le navigateur. Réessaie d'un toucher sur le bouton." };
  }
  rendreReglages();
  $("reglages-copier")?.focus({ preventScroll: true });
}

function panneauExport() {
  const s = el("section", "panneau surface");
  s.setAttribute("aria-labelledby", "reglages-export-titre");
  const t = el("h2", "panneau__titre", "Export");
  t.id = "reglages-export-titre";
  const b = bouton("reglages-copier", "btn btn--contour", "Copier l'export");
  b.addEventListener("click", copierExport);
  const statut = el("p", "statut" + (UIR.export && UIR.export.ok ? " statut--ok" : ""), UIR.export ? UIR.export.texte : "");
  statut.id = "reglages-export-statut";
  statut.setAttribute("role", "status");
  s.append(t, el("p", "astuce", "Tout le carnet en texte JSON (séances, planning, repas, stock, réglages, pesées, programmes) dans le presse-papiers : le pont vers l'app HaltèrEgo."), b, statut);
  return s;
}

function rendreReglages() {
  if (enAttente("settings") || enAttente("plan")) { rendreSquelette("reglages", "Réglages"); return; }
  garderFocus(() => {
    const tete = el("header", "entete-ecran");
    const h1 = el("h1", "titre-ecran", "Réglages");
    h1.id = "reglages-titre";
    tete.append(h1, el("p", "entete-ecran__sous", "Objectifs, planning, synchronisation et export."));
    const grille = el("div", "reglages-grille" + (UI.entree ? " cascade" : ""));
    grille.append(...cascade([panneauCibles(), panneauObjectifs(), panneauPlanning(), panneauSynchro(), panneauExport()]));
    vider($("vue-reglages"), tete, grille);
  });
}
