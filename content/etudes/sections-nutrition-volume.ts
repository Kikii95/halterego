import { sourcesNumero } from "./sources";
import type { SectionEtudes } from "./types";

export const SECTIONS_NUTRITION_VOLUME: readonly SectionEtudes[] = [
  {
    id: "surplus",
    ancre: "surplus",
    titre: "Surplus calorique",
    niveau: "moyen",
    verdict:
      "Un surplus modéré (+300 à +500 kcal) construit autant de muscle qu'un gros surplus. L'excédent part en gras.",
    paragraphes: [
      "Chez 39 athlètes d'élite suivis 8 à 12 semaines, le groupe qui mangeait le plus a pris davantage de poids et de gras (+15 % contre +3 %), sans écart de masse maigre [1]. Chez 21 pratiquants entraînés, comparer maintenance, +5 % et +15 % pendant 8 semaines mène à la même lecture : grossir plus vite ajoute surtout du gras [2]. Le plus gros surplus y a toutefois fait un peu mieux progresser le développé couché.",
    ],
    limites: [
      "Limites : petits effectifs, sujets déjà entraînés, durées courtes. Un débutant tolère sans doute le haut de la fourchette.",
    ],
    reperes: {
      colonnes: ["Option", "Muscle", "Gras", "Avis"],
      lignes: [
        {
          cellules: ["Maintenance", "Possible chez le débutant, plus lent", "Aucun"],
          avis: {
            libelle: "Second choix",
            ton: "second_choix",
          },
        },
        {
          cellules: ["+300 à +500 kcal", "Proche du maximum", "Limité"],
          avis: {
            libelle: "Recommandé",
            ton: "recommande",
          },
        },
        {
          cellules: ["+1000 kcal et plus", "Pas de gain démontré en plus", "Nettement plus"],
          avis: {
            libelle: "À éviter",
            ton: "a_eviter",
          },
        },
      ],
    },
    pourToi:
      "2700 kcal, 2900 les jours de séance. La balance tranche : +0,25 à 0,5 kg par semaine, sinon on ajuste par paliers de 200.",
    sources: sourcesNumero(1, 2),
  },
  {
    id: "prot",
    ancre: "prot",
    titre: "Protéines",
    niveau: "solide",
    verdict:
      "Viser environ 1,6 g par kg de poids et par jour. Au-delà, le gain de muscle supplémentaire n'est plus mesurable.",
    paragraphes: [
      "Une méta-analyse de 49 essais et 1863 participants situe le plateau vers 1,6 g/kg/jour [3]. Une seconde, sur 74 essais, retrouve un petit bénéfice sur la masse maigre à partir de 1,6 g/kg chez les moins de 65 ans qui s'entraînent [4].",
    ],
    limites: [],
    reperes: {
      colonnes: ["Apport", "Pour 64 kg", "Avis"],
      lignes: [
        {
          cellules: ["Moins de 1,2 g/kg", "Moins de 77 g"],
          avis: {
            libelle: "Insuffisant",
            ton: "a_eviter",
          },
        },
        {
          cellules: ["1,6 g/kg", "~105 g"],
          avis: {
            libelle: "Seuil utile",
            ton: "recommande",
          },
        },
        {
          cellules: ["2 g/kg", "~130 g"],
          avis: {
            libelle: "Marge de sécurité",
            ton: "recommande",
          },
        },
        {
          cellules: ["Plus de 2,2 g/kg", "Plus de 140 g"],
          avis: {
            libelle: "Inutile, pas nocif",
            ton: "second_choix",
          },
        },
      ],
    },
    pourToi:
      "Ton objectif de 130 g est déjà au-dessus du seuil. Un jour à 105-110 g reste un bon jour.",
    sources: sourcesNumero(3, 4),
  },
  {
    id: "volume",
    ancre: "volume",
    titre: "Volume d'entraînement",
    niveau: "solide",
    verdict:
      "Plus de séries par muscle et par semaine donne plus de muscle, avec un rendement qui s'aplatit. Zone cible : 10 à 20 séries.",
    paragraphes: [
      "La méta-régression de référence (15 études) montre une relation dose-réponse entre séries hebdomadaires et taille du muscle, les meilleurs résultats étant au-dessus de 9-10 séries [5]. Chez des hommes entraînés, une revue de 2022 ne voit pas d'écart entre volume modéré (12 à 20) et élevé (plus de 20) pour le quadriceps et le biceps, et retient 12 à 20 séries comme repère [6].",
    ],
    limites: ["On compte les séries « dures », terminées près de l'échec."],
    reperes: {
      colonnes: ["Séries / muscle / semaine", "Effet", "Avis"],
      lignes: [
        {
          cellules: ["Moins de 5", "Progression, mais la plus faible"],
          avis: {
            libelle: "Minimum vital",
            ton: "second_choix",
          },
        },
        {
          cellules: ["5 à 9", "Intermédiaire"],
          avis: {
            libelle: "Correct en débutant",
            ton: "second_choix",
          },
        },
        {
          cellules: ["10 à 20", "Meilleurs résultats moyens"],
          avis: {
            libelle: "Recommandé",
            ton: "recommande",
          },
        },
        {
          cellules: ["Plus de 20", "Pas mieux en moyenne, sauf peut-être triceps"],
          avis: {
            libelle: "Rarement utile",
            ton: "second_choix",
          },
        },
      ],
    },
    pourToi:
      "Pecs 16, biceps 11, dos 12, jambes 16 séries par semaine. Les triceps sont à 9 séries directes, complétées par tous les développés.",
    sources: sourcesNumero(5, 6),
  },
  {
    id: "freq",
    ancre: "freq",
    titre: "Fréquence par muscle",
    niveau: "solide",
    verdict:
      "À volume égal, 1, 2 ou 3 fois par semaine donnent des résultats proches. La fréquence sert surtout à répartir le volume.",
    paragraphes: [
      "La méta-analyse de 2019 (25 études) ne trouve pas de différence notable entre fréquences quand le volume est identique [7]. Une analyse plus ancienne voyait 2 fois mieux qu'une [8], mais le volume n'y était pas toujours égal : fréquence plus haute voulait souvent dire plus de séries.",
    ],
    limites: [],
    reperes: {
      colonnes: ["Fréquence", "À volume égal", "En pratique"],
      lignes: [
        {
          cellules: ["1× / semaine", "Équivalent"],
          avis: {
            libelle: "Dur de caser 12+ séries de qualité",
            ton: "second_choix",
          },
        },
        {
          cellules: ["2× / semaine", "Équivalent"],
          avis: {
            libelle: "Le plus simple à tenir",
            ton: "recommande",
          },
        },
        {
          cellules: ["3× et plus", "Équivalent"],
          avis: {
            libelle: "Utile pour un très gros volume",
            ton: "second_choix",
          },
        },
      ],
    },
    pourToi:
      "Ton nouveau split touche pecs, bras et dos 2 fois. L'intérêt, c'est la qualité : 8 séries fraîches deux fois valent mieux que 16 d'affilée.",
    sources: sourcesNumero(7, 8),
  },
  {
    id: "echec",
    ancre: "echec",
    titre: "Aller à l'échec ou non",
    niveau: "moyen",
    verdict:
      "S'approcher de l'échec compte. Y aller à chaque série n'apporte presque rien de plus.",
    paragraphes: [
      "Sur 15 études, s'entraîner à l'échec donne un avantage qualifié de trivial, et rien ne montre que l'échec musculaire strict fasse mieux que s'arrêter juste avant [9]. Une série de méta-régressions de 2024 exprime la même idée en « reps en réserve » : pour le muscle, plus on finit près de l'échec, mieux c'est, avec un bénéfice qui diminue [10].",
    ],
    limites: [],
    reperes: {
      colonnes: ["Arrêt de la série", "Muscle", "Fatigue", "Avis"],
      lignes: [
        {
          cellules: ["5 reps ou plus en réserve", "Stimulus plus faible", "Basse"],
          avis: {
            libelle: "Trop facile",
            ton: "a_eviter",
          },
        },
        {
          cellules: ["1 à 3 reps en réserve", "Proche du maximum", "Modérée"],
          avis: {
            libelle: "Recommandé",
            ton: "recommande",
          },
        },
        {
          cellules: ["Échec complet", "Avantage minime", "Élevée"],
          avis: {
            libelle: "Dernière série, petits exos",
            ton: "second_choix",
          },
        },
      ],
    },
    pourToi:
      "1-2 reps en réserve sur les petits exos, 2-3 sur les gros (développés, squat). La série s'arrête quand la technique casse.",
    sources: sourcesNumero(9, 10),
  },
];
