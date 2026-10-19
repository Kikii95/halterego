window.DA_PAGE = { titre: "HaltèrEgo : sa DA", lede: "Le tableau d'affichage de la salle : chrono mural, disques calibrés, craie. Entoure ce qui te parle ou ce qui cloche." };
window.DA_DONNEES = [{
  id: "halterego", nom: "HaltèrEgo", objet: "Le tableau d'affichage de la salle et les disques calibrés",
  principe: "C'est le chrono mural et la barre chargée de la salle, pas une app de fitness. On lit le temps et la charge à un mètre, entre deux séries.",
  echec: "si un écran ressemble à Hevy, Strong ou MyFitnessPal, il est raté",
  polices: "Big Shoulders (affichage, chiffres) · Barlow (texte) · Barlow Semi Condensed (libellés)",
  couleur: "rouge LED = le temps, seulement · ambre = attention et focus · craie = validé et texte · couleurs IPF = sur un disque dessiné uniquement",
  signature: "Afficheur 7 segments, barre chargée calculée, lampes du juge, étiquette de calibrage, rack du jour, moletage",
  tests: "pnpm verify vert (build, lint, types, tests, secrets) · 0 valeur absolue depuis da-origine · 6 vues relues",
  clair: false, verdict: "« A — Le chrono d'abord : le temps est l'information n° 1 du repos, lisible à un mètre. »",
  ecrans: [{ id: "00-embleme", label: "Icône" }, { id: "01-seance", label: "Séance (repos)" }, { id: "02-connexion", label: "Connexion" }],
  passes: [
    { dossier: "origine", court: "Origine", note: null, tag: "da-origine", ref: "da-origine · b7eb530",
      changements: ["Thème provisoire repris du socle", "Icône haltère générique", "Pas d'écran de séance"] },
    { dossier: "passe-1", court: "Passe 1", note: 8, tag: "design/da", ref: "design/da · 76dd2dc",
      changements: ["Variante A + 3 corrections du juge (actions au pouce, bande de séries, charge géante)", "Emblème : le H à segments", "Primitives réécrites aux tokens, pictos maison à la place de lucide"] }
  ],
  faible: ["Sur petit mobile, la barre au pouce recouvre le bas de la bande de séries tant qu'on n'a pas défilé", "Écrans Aujourd'hui, Repas, Bilan : codés dans leurs phases (P2 à P5)"],
  pied: ["Branche design/da · captures dans design/captures/passe-1", "Design System : https://claude.ai/artifact/CTEb4PH6dZN4k3fb5SCBCG · Canevas des variantes : https://claude.ai/artifact/VmsERrxM1C2F629YcJtX5g"]
}];
