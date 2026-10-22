window.DA_PAGE = { titre: "HaltèrEgo : sa DA", lede: "En prod : retouche 1 « l'instrument ». En attente sur la branche design/da-v2 : la v2, la même âme tenue sur toute l'app (4 passes jugées, 7,5/10). Entoure ce qui te parle, laisse une remarque sur ce qui cloche." };
window.DA_DONNEES = [{
  id: "halterego", nom: "HaltèrEgo", objet: "Un instrument de précision",
  principe: "Fond noir mat, chiffres nets et fins, filets d'un pixel, une seule lumière qui dit « ça avance ». Chaque chiffre clé déplie son calcul. Le geste passe avant l'effet : l'action due arrive en premier, au pouce.",
  echec: "si un écran ressemble à une app de fitness (Hevy, MyFitnessPal) ou à un objet de salle (LED, disques colorés), il est raté",
  polices: "Hanken Grotesk (interface, grands chiffres fins) · Geist Mono (étiquettes, formules, valeurs)",
  couleur: "lime = ce qui avance (repos, série validée, actif, record), toujours en lumière, jamais en aplat · blanc = l'action principale · rouge = erreur seulement · le reste en gris neutres",
  signature: "Anneau de repos qui se consume, cadran du jour à arcs légendés, réglet qui porte une mesure, calcul déplié, dosette repas, courbe du bilan sourcée, emblème H",
  tests: "pnpm verify vert (128 tests) · 0 valeur absolue · 24 écrans × 6 vues (390 px → 4K) relus à chaque passe",
  clair: false,
  verdict: "« La passe 4 trouve enfin une âme, celle de l'instrument de précision sombre, sans jamais tomber dans le jouet. Mais quelques mises en page sur bureau la gardent juste sous la barre de mise en prod. »",
  ecrans: [
    { id: "01-seance", label: "Séance (repos)" }, { id: "03-jour", label: "Aujourd'hui" }, { id: "04-serie", label: "Séance (série)" },
    { id: "05-repas", label: "Repas" }, { id: "06-dosage", label: "Dosage d'un aliment" }, { id: "07-bilan", label: "Bilan du dimanche" },
    { id: "08-profil", label: "Profil et calcul" }, { id: "09-detail", label: "Détail de séance" }, { id: "02-connexion", label: "Connexion" },
    { id: "10-consentement", label: "Consentement" }, { id: "00-embleme", label: "Icône" }
  ],
  passes: [
    { dossier: "origine", court: "Origine", note: null, tag: "da-origine", ref: "da-origine · b7eb530",
      changements: ["Thème provisoire repris du socle", "Icône haltère générique", "Pas d'écran de séance"] },
    { dossier: "passe-1", court: "v1 · passe 1", note: null, tag: "design/da", ref: "design/da · 76dd2dc (rejetée)",
      changements: ["Tableau d'affichage : chrono LED, disques IPF colorés, craie", "Emblème H à segments", "Rejetée : « ça fait jouet, pas clean »"] },
    { dossier: "retouche-1", court: "v1 · retouche 1 (en prod)", note: 5.5, tag: "da-v2-origine", ref: "main · 3a26499",
      changements: ["Noir neutre, un seul accent porté en lumière, anneau de repos, calcul déplié", "Repas, bilan, profil, consentement : état en prod, codés après la DA sans passe jugée", "Juge v2 : « propre mais fade, cartes grises empilées, îlot en 4K »"] },
    { dossier: "v2-passe-1", court: "v2 · passe 1", note: 6.5, tag: "da-v2-passe-1", ref: "da-v2-passe-1 · 8214e27",
      changements: ["Réglet gradué sous les titres, cadran du jour, anneau de marque à l'entrée", "Panneaux et interrupteurs réécrits aux tokens, échelle jusqu'à la 4K", "Juge : signature trouvée mais appliquée par endroits, finitions de kit"] },
    { dossier: "v2-passe-2", court: "v2 · passe 2", note: 7, tag: "da-v2-passe-2", ref: "da-v2-passe-2 · 296c927",
      changements: ["Arc du jour au lime, anneaux des macros, date JJ/MM/AAAA", "Séance en pleine hauteur en 4K, connexion en une composition", "Juge : « le décor avant le geste », bouton qui compte sous le pli"] },
    { dossier: "v2-passe-3", court: "v2 · passe 3", note: 7, tag: "da-v2-passe-3", ref: "da-v2-passe-3 · 62da74c",
      changements: ["Repos et Aujourd'hui au pouce, arcs légendés, espaces fines des milliers", "Bouton « Valider la série » en lumière, barres de détail à l'échelle", "Juge : tient de 390 à 4K, hiérarchie d'usage encore perdue par endroits"] },
    { dossier: "v2-passe-4", court: "v2 · passe 4 (retenue)", note: 7.5, tag: "da-v2-passe-4", ref: "da-v2-passe-4 · 46c718d",
      changements: ["Action due en tête (bilan à valider, Appliquer visible en 4K), bouton principal blanc", "Chrono à pleine taille avec l'arc consumé, Face ID en premier à la connexion", "Réglet qui porte une mesure lisible (kcal, séries), repas : total du jour en tête"] }
  ],
  faible: [
    "Aujourd'hui au bureau : la carte « Séance en cours » s'étire sur la hauteur du cadran, « Reprendre » en bas d'un vide",
    "Série et Avant la séance au bureau : liste qui flotte, colonne droite vide sous « Commencer »",
    "Aujourd'hui au pouce : quatre anneaux concentriques, les trois gris se lisent mal à un mètre",
    "Repos au pouce : « Passer le repos » à mi-hauteur ; libellé « sur 3:00 · exo précédent » ambigu",
    "Bilan en 4K : la colonne droite dépasse le bas de l'écran ; réglet répété sur 4 écrans, à surveiller"
  ],
  pied: [
    "v2 : branche design/da-v2, worktree ~/projects/perso/wt-da/halterego-v2, rapport ~/projects/perso/wt-da/_captures/halterego-v2/RAPPORT.md (24 écrans × 6 vues par passe)",
    "Session d'essai : http://localhost:3300 (base locale de démo ; compte et mot de passe jetables dans _captures/halterego-v2/scripts/seed.ts)",
    "Design System : https://claude.ai/artifact/CTEb4PH6dZN4k3fb5SCBCG · Canevas des variantes : https://claude.ai/artifact/VmsERrxM1C2F629YcJtX5g"
  ]
}];
