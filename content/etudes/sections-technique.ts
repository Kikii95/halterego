import { sourcesNumero } from "./sources";
import type { SectionEtudes } from "./types";

export const SECTIONS_TECHNIQUE: readonly SectionEtudes[] = [
  {
    id: "charge",
    ancre: "charge",
    titre: "Charges lourdes ou légères",
    niveau: "solide",
    verdict:
      "De 6 à 30 reps, le muscle grossit pareil si la série finit près de l'échec. Le lourd donne plus de force maximale.",
    paragraphes: [
      "La méta-analyse de 2017 conclut que le muscle se développe sur un large éventail de charges, les charges lourdes gardant l'avantage en force maximale [11]. Une méta-analyse en réseau de 2021, limitée aux séries menées à l'échec, confirme l'égalité pour le muscle et l'avantage du lourd et du modéré pour la force [12].",
    ],
    limites: [],
    reperes: {
      colonnes: ["Plage", "Muscle", "Force max", "Avis"],
      lignes: [
        {
          cellules: ["Lourd, 8 reps ou moins", "Équivalent", "Meilleure"],
          avis: {
            libelle: "Gros exos, articulations à ménager",
            ton: "second_choix",
          },
        },
        {
          cellules: ["Modéré, 8 à 15 reps", "Équivalent", "Bonne"],
          avis: {
            libelle: "Le plus pratique",
            ton: "recommande",
          },
        },
        {
          cellules: ["Léger, plus de 15 reps", "Équivalent si à l'échec", "Moindre"],
          avis: {
            libelle: "Très pénible, utile en isolation",
            ton: "second_choix",
          },
        },
      ],
    },
    pourToi:
      "Tes fourchettes (6-10 sur les gros exos, 8-15 ailleurs) sont dans la zone la plus rentable en temps.",
    sources: sourcesNumero(11, 12),
  },
  {
    id: "tempo",
    ancre: "tempo",
    titre: "Tempo des répétitions",
    niveau: "moyen",
    verdict:
      "Entre 2 et 8 secondes par répétition, le tempo ne change presque rien. Monter franchement, descendre en contrôle.",
    paragraphes: [
      "La méta-analyse de 2015 trouve des résultats similaires pour des répétitions de 0,5 à 8 secondes [13]. Une revue de 2024 sur la technique retient 2 à 8 secondes par répétition et insiste davantage sur l'amplitude, en particulier le travail en position étirée [14]. Les travaux récents qui séparent montée et descente vont dans le même sens : ralentir volontairement l'une ou l'autre ne rapporte pas grand-chose [15].",
    ],
    limites: [
      "Une répétition ralentit toute seule en fin de série : c'est la fatigue, pas un tempo choisi, et c'est normal. Les deux dernières lignes du tableau reposent surtout sur le raisonnement, faute d'essais.",
    ],
    reperes: {
      colonnes: ["Méthode", "Ce qu'on sait", "Avis"],
      lignes: [
        {
          cellules: [
            "Montée franche, descente contrôlée (2-3 s)",
            "Dans la plage efficace, charge et reps maximales",
          ],
          avis: {
            libelle: "Par défaut",
            ton: "recommande",
          },
        },
        {
          cellules: [
            "Descente lente (4 s et plus)",
            "Pas de gain de muscle démontré par rapport à 2 s ; moins de reps à charge égale",
          ],
          avis: {
            libelle: "Utile pour apprendre un geste",
            ton: "second_choix",
          },
        },
        {
          cellules: [
            "Montée lente volontaire",
            "Aucun avantage montré ; oblige à baisser la charge",
          ],
          avis: {
            libelle: "Sans intérêt",
            ton: "second_choix",
          },
        },
        {
          cellules: [
            "Lent dans les deux sens (10 s et plus par rep)",
            "Probablement moins efficace",
          ],
          avis: {
            libelle: "À éviter",
            ton: "a_eviter",
          },
        },
        {
          cellules: [
            "Explosif dans les deux sens (descente lâchée)",
            "Peu étudié ; la phase de descente n'est plus freinée par le muscle",
          ],
          avis: {
            libelle: "À éviter",
            ton: "a_eviter",
          },
        },
      ],
    },
    pourToi:
      "Pousse ou tire franchement, redescends en 2 secondes environ, sans rebond ni élan. Ne compte pas les secondes.",
    sources: sourcesNumero(13, 14, 15),
  },
  {
    id: "repos",
    ancre: "repos",
    titre: "Temps de repos entre séries",
    niveau: "moyen",
    verdict:
      "Se reposer plus de 60 secondes donne un petit avantage. Au-delà de 90 secondes, plus de différence mesurable pour le muscle.",
    paragraphes: [
      "La méta-analyse bayésienne de 2024 (9 études) conclut à un petit bénéfice des repos de plus de 60 secondes, sans écart appréciable au-delà de 90 secondes [16]. Les intervalles de confiance se recouvrent largement : l'effet est faible et incertain.",
    ],
    limites: [],
    reperes: {
      colonnes: ["Repos", "Effet sur le muscle", "Avis"],
      lignes: [
        {
          cellules: ["Moins de 60 s", "Légèrement moins bon : moins de reps aux séries suivantes"],
          avis: {
            libelle: "Seulement si pressé",
            ton: "second_choix",
          },
        },
        {
          cellules: ["60 à 90 s", "Bon compromis"],
          avis: {
            libelle: "Exos d'isolation",
            ton: "recommande",
          },
        },
        {
          cellules: ["2 à 3 min", "Équivalent à 90 s, plus de charge possible"],
          avis: {
            libelle: "Gros exos",
            ton: "recommande",
          },
        },
        {
          cellules: ["Plus de 3 min", "Pas de gain en plus"],
          avis: {
            libelle: "Utile en force pure",
            ton: "second_choix",
          },
        },
      ],
    },
    pourToi:
      "Garde 60 s sur les curls et élévations, 90 à 120 s sur les développés et le squat. Si une série chute de plus de 3-4 reps, ajoute 30 s.",
    sources: sourcesNumero(16),
  },
  {
    id: "superset",
    ancre: "superset",
    titre: "Supersets",
    niveau: "moyen",
    verdict:
      "Mêmes gains de muscle et de force qu'en séries classiques, pour des séances nettement plus courtes. Plus dur à encaisser.",
    paragraphes: [
      "La méta-analyse de 2025 (19 études, 313 participants) trouve un nombre de reps et un volume comparables, des séances plus courtes, davantage de lactate et d'effort perçu, et des adaptations à long terme similaires [17]. Un essai sur 43 pratiquants entraînés obtient les mêmes épaisseurs musculaires avec des séances 36 % plus courtes [18]. Un autre essai rappelle que le superset réduit presque de moitié la durée, au prix d'une forte demande métabolique [19].",
    ],
    limites: [
      "Les deux dernières lignes du tableau viennent de la logique des études et de la pratique, pas d'essais dédiés.",
    ],
    reperes: {
      colonnes: ["Type", "Intérêt", "Avis"],
      lignes: [
        {
          cellules: [
            "Muscles opposés (biceps + triceps, pecs + dos)",
            "Un muscle récupère pendant que l'autre travaille",
          ],
          avis: {
            libelle: "Le meilleur choix",
            ton: "recommande",
          },
        },
        {
          cellules: [
            "Muscles sans rapport (épaules + mollets)",
            "Gain de temps, peu d'interférence",
          ],
          avis: {
            libelle: "Très bien",
            ton: "recommande",
          },
        },
        {
          cellules: ["Même muscle (curl + curl)", "Le second exo perd beaucoup de reps"],
          avis: {
            libelle: "Occasionnel",
            ton: "second_choix",
          },
        },
        {
          cellules: [
            "Deux gros exos (squat + rowing lourd)",
            "Essoufflement, technique qui se dégrade",
          ],
          avis: {
            libelle: "À éviter",
            ton: "a_eviter",
          },
        },
      ],
    },
    pourToi:
      "Ton superset curl incliné + extension nuque est du bon type. Tu peux en ajouter un (curl marteau + dips) si la séance Haut B déborde.",
    sources: sourcesNumero(17, 18, 19),
  },
];
