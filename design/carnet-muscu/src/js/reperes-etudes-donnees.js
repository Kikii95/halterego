// Dossier « Ce que disent les études » repris de la page d'origine, contenu inchangé (synthèse du 10 décembre 2026).
// Tableau : la dernière cellule de chaque ligne est l'avis, avec son ton (g recommandé, o second choix, r à éviter).
export const ETUDES_INTRO = {
  titre: "Prise de muscle : ce que disent les études",
  chapeau: "Le volume de travail, l'effort par série et un surplus calorique modéré font l'essentiel du résultat. Le tempo, le temps de repos et les supersets jouent à la marge : ils servent surtout à gagner du temps ou du confort.",
  meta: "Synthèse du 10 décembre 2026 · sources : méta-analyses et essais randomisés, liens en fin de section",
  leviers: [
    ["Volume (séries/sem.)", 0.95, "levier n°1"], ["Effort par série", 0.85, "près de l'échec"], ["Surplus + protéines", 0.8, "modéré suffit"],
    ["Fréquence", 0.4, "sert à caser le volume"], ["Charge / reps", 0.3, "large plage efficace"], ["Temps de repos", 0.25, "plus de 60 s"],
    ["Tempo", 0.15, "2 à 8 s par rep"], ["Supersets", 0.1, "gain de temps"],
  ],
  noteClassement: "Ce classement est une lecture d'ensemble des études ci-dessous, pas une mesure.",
  niveaux: [["solide", "plusieurs méta-analyses concordantes"], ["moyen", "peu d'études ou résultats partagés"], ["faible", "surtout du raisonnement"]],
};

export const REGLE_FOURCHETTE = {
  titre: "Fourchette « 8-12 reps »",
  texte: "Tu t'arrêtes à 1-2 reps de l'échec (2-3 sur les gros exos), où que ça tombe.",
  etapes: [
    "Reps qui baissent d'une série à l'autre : normal.",
    "Toutes les séries au haut de la fourchette → charge au-dessus la fois d'après.",
    "Une série sous le bas → trop lourd, tu baisses.",
    "La série s'arrête dès que la technique casse.",
  ],
};

export const ETUDES_SECTIONS_1 = [
  {
    id: "surplus", titre: "Surplus calorique", niveau: "moyen",
    verdict: "Un surplus modéré (+300 à +500 kcal) construit autant de muscle qu'un gros surplus. L'excédent part en gras.",
    colonnes: ["Option", "Muscle", "Gras", "Avis"],
    lignes: [
      ["Maintenance", "Possible chez le débutant, plus lent", "Aucun", ["Second choix", "o"]],
      ["+300 à +500 kcal", "Proche du maximum", "Limité", ["Recommandé", "g"]],
      ["+1000 kcal et plus", "Pas de gain démontré en plus", "Nettement plus", ["À éviter", "r"]],
    ],
    textes: ["Chez 39 athlètes d'élite suivis 8 à 12 semaines, le groupe qui mangeait le plus a pris davantage de poids et de gras (+15 % contre +3 %), sans écart de masse maigre [1]. Chez 21 pratiquants entraînés, comparer maintenance, +5 % et +15 % pendant 8 semaines mène à la même lecture : grossir plus vite ajoute surtout du gras [2]. Le plus gros surplus y a toutefois fait un peu mieux progresser le développé couché."],
    notes: ["Limites : petits effectifs, sujets déjà entraînés, durées courtes. Un débutant tolère sans doute le haut de la fourchette."],
    pourToi: "2700 kcal, 2900 les jours de séance. La balance tranche : +0,25 à 0,5 kg par semaine, sinon on ajuste par paliers de 200.",
    sources: [1, 2],
  },
  {
    id: "prot", titre: "Protéines", niveau: "solide",
    verdict: "Viser environ 1,6 g par kg de poids et par jour. Au-delà, le gain de muscle supplémentaire n'est plus mesurable.",
    colonnes: ["Apport", "Pour 64 kg", "Avis"],
    lignes: [
      ["Moins de 1,2 g/kg", "Moins de 77 g", ["Insuffisant", "r"]],
      ["1,6 g/kg", "~105 g", ["Seuil utile", "g"]],
      ["2 g/kg", "~130 g", ["Marge de sécurité", "g"]],
      ["Plus de 2,2 g/kg", "Plus de 140 g", ["Inutile, pas nocif", "o"]],
    ],
    textes: ["Une méta-analyse de 49 essais et 1863 participants situe le plateau vers 1,6 g/kg/jour [3]. Une seconde, sur 74 essais, retrouve un petit bénéfice sur la masse maigre à partir de 1,6 g/kg chez les moins de 65 ans qui s'entraînent [4]."],
    notes: [],
    pourToi: "Ton objectif de 130 g est déjà au-dessus du seuil. Un jour à 105-110 g reste un bon jour.",
    sources: [3, 4],
  },
  {
    id: "volume", titre: "Volume d'entraînement", niveau: "solide",
    verdict: "Plus de séries par muscle et par semaine donne plus de muscle, avec un rendement qui s'aplatit. Zone cible : 10 à 20 séries.",
    colonnes: ["Séries / muscle / semaine", "Effet", "Avis"],
    lignes: [
      ["Moins de 5", "Progression, mais la plus faible", ["Minimum vital", "o"]],
      ["5 à 9", "Intermédiaire", ["Correct en débutant", "o"]],
      ["10 à 20", "Meilleurs résultats moyens", ["Recommandé", "g"]],
      ["Plus de 20", "Pas mieux en moyenne, sauf peut-être triceps", ["Rarement utile", "o"]],
    ],
    textes: ["La méta-régression de référence (15 études) montre une relation dose-réponse entre séries hebdomadaires et taille du muscle, les meilleurs résultats étant au-dessus de 9-10 séries [5]. Chez des hommes entraînés, une revue de 2022 ne voit pas d'écart entre volume modéré (12 à 20) et élevé (plus de 20) pour le quadriceps et le biceps, et retient 12 à 20 séries comme repère [6]."],
    notes: ["On compte les séries « dures », terminées près de l'échec."],
    pourToi: "Pecs 16, biceps 11, dos 12, jambes 16 séries par semaine. Les triceps sont à 9 séries directes, complétées par tous les développés.",
    sources: [5, 6],
  },
  {
    id: "freq", titre: "Fréquence par muscle", niveau: "solide",
    verdict: "À volume égal, 1, 2 ou 3 fois par semaine donnent des résultats proches. La fréquence sert surtout à répartir le volume.",
    colonnes: ["Fréquence", "À volume égal", "En pratique"],
    lignes: [
      ["1× / semaine", "Équivalent", ["Dur de caser 12+ séries de qualité", "o"]],
      ["2× / semaine", "Équivalent", ["Le plus simple à tenir", "g"]],
      ["3× et plus", "Équivalent", ["Utile pour un très gros volume", "o"]],
    ],
    textes: ["La méta-analyse de 2019 (25 études) ne trouve pas de différence notable entre fréquences quand le volume est identique [7]. Une analyse plus ancienne voyait 2 fois mieux qu'une [8], mais le volume n'y était pas toujours égal : fréquence plus haute voulait souvent dire plus de séries."],
    notes: [],
    pourToi: "Ton nouveau split touche pecs, bras et dos 2 fois. L'intérêt, c'est la qualité : 8 séries fraîches deux fois valent mieux que 16 d'affilée.",
    sources: [7, 8],
  },
  {
    id: "echec", titre: "Aller à l'échec ou non", niveau: "moyen",
    verdict: "S'approcher de l'échec compte. Y aller à chaque série n'apporte presque rien de plus.",
    colonnes: ["Arrêt de la série", "Muscle", "Fatigue", "Avis"],
    lignes: [
      ["5 reps ou plus en réserve", "Stimulus plus faible", "Basse", ["Trop facile", "r"]],
      ["1 à 3 reps en réserve", "Proche du maximum", "Modérée", ["Recommandé", "g"]],
      ["Échec complet", "Avantage minime", "Élevée", ["Dernière série, petits exos", "o"]],
    ],
    textes: ["Sur 15 études, s'entraîner à l'échec donne un avantage qualifié de trivial, et rien ne montre que l'échec musculaire strict fasse mieux que s'arrêter juste avant [9]. Une série de méta-régressions de 2024 exprime la même idée en « reps en réserve » : pour le muscle, plus on finit près de l'échec, mieux c'est, avec un bénéfice qui diminue [10]."],
    notes: [],
    pourToi: "1-2 reps en réserve sur les petits exos, 2-3 sur les gros (développés, squat). La série s'arrête quand la technique casse.",
    sources: [9, 10],
  },
];
