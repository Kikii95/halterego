window.DA_PAGE = { titre: "HaltèrEgo : sa DA", lede: "Retouche 1 : l'instrument propre remplace le tableau d'affichage jugé « jouet ». Entoure ce qui te parle, laisse une remarque sur ce qui cloche." };
window.DA_DONNEES = [{
  id: "halterego", nom: "HaltèrEgo", objet: "Un instrument de précision",
  principe: "Fond noir mat, chiffres nets et fins, filets d'un pixel, une seule lumière qui dit « ça avance ». Chaque chiffre clé déplie son calcul.",
  echec: "si un écran ressemble à une app de fitness (Hevy, MyFitnessPal) ou à un objet de salle (LED, disques colorés), il est raté",
  polices: "Hanken Grotesk (interface, grands chiffres fins) · Geist Mono (étiquettes, formules, valeurs)",
  couleur: "signal citron = ce qui avance (repos, série validée, actif) · rouge = erreur seulement · tout le reste en gris neutres",
  signature: "Anneau de repos, plan de charge monochrome, lignes de série à point, calcul déplié, jauges de macros, emblème H",
  tests: "pnpm verify vert (20 tests) · 0 valeur absolue dans l'app · 6 vues relues (mobile à 4K)",
  clair: false, verdict: "« Passe 1 rejetée par Killian : ça fait jouet. Retouche 1 alignée sur JARVIS et obsidian-web, à juger par toi. »",
  ecrans: [{ id: "00-embleme", label: "Icône" }, { id: "01-seance", label: "Séance (repos)" }, { id: "03-jour", label: "Aujourd'hui" }, { id: "02-connexion", label: "Connexion" }],
  passes: [
    { dossier: "origine", court: "Origine", note: null, tag: "da-origine", ref: "da-origine · b7eb530",
      changements: ["Thème provisoire repris du socle", "Icône haltère générique", "Pas d'écran de séance"] },
    { dossier: "passe-1", court: "Passe 1", note: null, tag: "design/da", ref: "design/da · 76dd2dc (rejetée)",
      changements: ["Tableau d'affichage : chrono LED, disques IPF colorés, craie", "Emblème H à segments", "Rejetée : « ça fait jouet, pas clean »"] },
    { dossier: "retouche-1", court: "Retouche 1", note: null, tag: "design/da", ref: "design/da · 3235ed8",
      changements: ["Noir neutre, un seul accent porté en lumière", "Anneau de repos, plan de charge en schéma, séries en lignes", "Calcul déplié et jauges de macros (écran Aujourd'hui)", "Nouvel emblème : H en barre vue de face, point de signal"] }
  ],
  faible: ["Sur petit mobile, l'écran de séance défile pour atteindre les séries et les boutons", "Repas et Bilan pas encore maquettés (phases 4 et 5)"],
  pied: ["Branche design/da · captures dans design/captures/retouche-1 · essai local : http://localhost:3300/vitrine et /vitrine/jour", "Design System : https://claude.ai/artifact/CTEb4PH6dZN4k3fb5SCBCG · Canevas des variantes : https://claude.ai/artifact/VmsERrxM1C2F629YcJtX5g"]
}];
