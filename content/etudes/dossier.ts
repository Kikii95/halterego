export const ANCRE_REPERES = "reperes";
export const ANCRE_REGLE = "regle";
export const ANCRE_SEANCES = "seances";
export const ANCRE_SOURCES = "sources";

export const INTRO_ETUDES = {
  titre: "Prise de muscle : ce que disent les études",
  chapeau:
    "Le volume de travail, l'effort par série et un surplus calorique modéré font l'essentiel du résultat. Le tempo, le temps de repos et les supersets jouent à la marge : ils servent surtout à gagner du temps ou du confort.",
  meta: "Synthèse du 10 décembre 2026 · sources : méta-analyses et essais randomisés, liens en fin de section",
  leviers: [
    {
      nom: "Volume (séries/sem.)",
      poids: 0.95,
      note: "levier n°1",
    },
    {
      nom: "Effort par série",
      poids: 0.85,
      note: "près de l'échec",
    },
    {
      nom: "Surplus + protéines",
      poids: 0.8,
      note: "modéré suffit",
    },
    {
      nom: "Fréquence",
      poids: 0.4,
      note: "sert à caser le volume",
    },
    {
      nom: "Charge / reps",
      poids: 0.3,
      note: "large plage efficace",
    },
    {
      nom: "Temps de repos",
      poids: 0.25,
      note: "plus de 60 s",
    },
    {
      nom: "Tempo",
      poids: 0.15,
      note: "2 à 8 s par rep",
    },
    {
      nom: "Supersets",
      poids: 0.1,
      note: "gain de temps",
    },
  ],
  noteClassement: "Ce classement est une lecture d'ensemble des études ci-dessous, pas une mesure.",
  niveaux: [
    {
      niveau: "solide",
      sens: "plusieurs méta-analyses concordantes",
    },
    {
      niveau: "moyen",
      sens: "peu d'études ou résultats partagés",
    },
    {
      niveau: "faible",
      sens: "surtout du raisonnement",
    },
    {
      niveau: "variable",
      sens: "dépend du produit, voir le tableau",
    },
  ],
} as const;

export const REGLE_FOURCHETTE = {
  ancre: "regle",
  titre: "Fourchette « 8-12 reps »",
  texte: "Tu t'arrêtes à 1-2 reps de l'échec (2-3 sur les gros exos), où que ça tombe.",
  etapes: [
    "Reps qui baissent d'une série à l'autre : normal.",
    "Toutes les séries au haut de la fourchette → charge au-dessus la fois d'après.",
    "Une série sous le bas → trop lourd, tu baisses.",
    "La série s'arrête dès que la technique casse.",
  ],
} as const;

export const NOTE_FIN_ETUDES =
  "Ces études portent surtout sur de jeunes adultes, souvent des hommes, sur 6 à 12 semaines. Elles donnent des moyennes : ta réponse individuelle peut s'en écarter, d'où l'intérêt de suivre tes propres chiffres. Les « Pour toi » sont des conseils de coach déduits de ces résultats, pas des conclusions d'études.";
