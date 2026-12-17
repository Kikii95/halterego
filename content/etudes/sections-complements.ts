import { sourcesNumero } from "./sources";
import type { SectionEtudes } from "./types";

export const SECTIONS_COMPLEMENTS: readonly SectionEtudes[] = [
  {
    id: "complements",
    ancre: "complements",
    titre: "Compléments alimentaires",
    niveau: "variable",
    verdict:
      "Un seul complément a des preuves solides pour la prise de muscle : la créatine. La caféine aide un peu la performance. La protéine en poudre n'est que de la nourriture pratique. Le reste (BCAA, gainers, boosters de testostérone) est inutile ou presque quand on mange assez.",
    paragraphes: [
      "Créatine. La position officielle de la Société internationale de nutrition sportive (ISSN) résume des années d'études : la créatine augmente les réserves du muscle, ce qui améliore les efforts intenses et, avec le temps, les gains de l'entraînement [20]. Une méta-analyse de 2022 confirme qu'ajoutée à la musculation, elle augmente la masse maigre, un peu plus chez les hommes [21]. Une partie du gain mesuré sur la balance au début est de l'eau stockée dans le muscle [22].",
      "Caféine. Selon la position de l'ISSN de 2021, 3 à 6 mg par kg de poids, environ une heure avant l'effort, améliorent la performance chez les débutants comme chez les entraînés. Les doses plus fortes n'apportent rien de plus et donnent plus d'effets indésirables [23].",
      "Protéines végétales. Sur 161 hommes en musculation pendant 12 semaines, la protéine de pois a donné une hausse d'épaisseur du biceps comparable à la whey, et supérieure au placebo [24]. Un essai de 2025 trouve le même résultat avec un mélange soja-pois face à la whey [25].",
      "BCAA. Une revue de 2017 conclut qu'il n'est pas justifié d'affirmer que les BCAA seuls stimulent la construction du muscle chez l'humain : il faut tous les acides aminés essentiels, et une alimentation suffisante en protéines les apporte déjà [26].",
      "Boosters de testostérone. Sur 50 produits parmi les plus vendus, 90 % promettaient d'augmenter la testostérone, mais moins d'un quart avaient des données pour le soutenir, et certains dépassaient les doses maximales recommandées en zinc ou en vitamine B3 [27].",
    ],
    limites: [
      "Limites : ce sont surtout des études sur de jeunes adultes, sur quelques semaines à quelques mois. Le classement « Avis » est une synthèse de coach, pas un résultat d'étude.",
    ],
    reperes: {
      colonnes: ["Complément", "Effet sur le muscle", "Niveau de preuve", "Avis"],
      lignes: [
        {
          cellules: ["Créatine monohydrate", "Plus de force et de masse maigre avec l'entraînement", "Solide"],
          avis: { libelle: "Recommandé", ton: "recommande" },
        },
        {
          cellules: ["Caféine (café, avant la séance)", "Petit gain de force, de reps et d'endurance", "Solide"],
          avis: { libelle: "Optionnel", ton: "second_choix" },
        },
        {
          cellules: ["Protéine en poudre", "Aucun avantage sur les protéines des repas, à quantité égale", "Solide"],
          avis: { libelle: "Utile si tu manques de protéines", ton: "second_choix" },
        },
        {
          cellules: ["BCAA", "Aucun effet si l'apport en protéines est suffisant", "Moyen"],
          avis: { libelle: "Inutile", ton: "a_eviter" },
        },
        {
          cellules: ["Gainer", "Rien de plus qu'un repas riche en calories", "Faible"],
          avis: { libelle: "Inutile, le milkshake maison fait mieux", ton: "a_eviter" },
        },
        {
          cellules: ["Boosters de testostérone", "Allégations rarement étayées", "Moyen"],
          avis: { libelle: "À éviter", ton: "a_eviter" },
        },
      ],
    },
    reperesSecondaires: {
      titre: "Les types de protéines en poudre",
      tableau: {
        colonnes: ["Type", "Ce que c'est", "Pour qui"],
        lignes: [
          { cellules: ["Whey concentrée", "Protéine de lait, la plus courante", "La plupart des gens, la moins chère"] },
          { cellules: ["Whey isolate", "Whey plus filtrée, presque sans lactose ni graisses", "Ceux qui digèrent mal le lait"] },
          { cellules: ["Caséine", "Protéine de lait digérée lentement", "Avant de dormir, si on veut"] },
          { cellules: ["Végétale (pois, riz, soja)", "Protéines de plantes, souvent mélangées", "Végans, intolérants au lait"] },
          { cellules: ["Gainer", "Protéine + beaucoup de sucres", "Ceux qui n'arrivent vraiment pas à manger assez"] },
        ],
      },
      note: "À quantité égale de protéines, ces types donnent des résultats très proches. Ce qui compte, c'est la quantité sur la journée.",
    },
    pourToi: "",
    conseils: [
      "Créatine : 3 g par jour, tous les jours, séance ou pas. Pas de phase de charge. Avec un repas, bien diluée, pour ton estomac sensible.",
      "Préviens Claude le jour où tu commences : attends-toi à +0,5 à 1 kg d'eau sur la balance les 2-3 premières semaines. Ce n'est ni du gras ni du muscle.",
      "Protéine végétale (Weider, pois + riz, 23 g par dose) : seulement les jours où tu es en retard sur tes 130 g. Commence par une demi-dose, le pois peut ballonner.",
      "Milkshake maison + 1 dose de protéine : ton « gainer » à toi, environ 1100 kcal et 50 g de protéines, avec de vrais aliments.",
      "Café avant la séance : possible, mais évite après 16 h pour ne pas abîmer ton sommeil, et pas à jeun si ton estomac réagit.",
      "Inutile pour toi : BCAA, gainer acheté, boosters de testostérone.",
    ],
    sources: sourcesNumero(20, 21, 22, 23, 24, 25, 26, 27),
  },
];
