// Séance à proposer fictive pour la vitrine : aucune donnée réelle.
export const SEANCE_A_PROPOSER = {
  id: "vitrine-haut-du-corps",
  titre: "Haut du corps, trois séries",
  pour: "Débutant, trois séances par semaine",
  duree: "55 min",
  chapeau: "Une séance simple pour installer les gestes de poussée et de tirage, sans chercher l'échec.",
  creeA: "2026-12-01T08:00:00.000Z",
  regles: ["Repos de 2 min sur les exercices lourds.", "Note chaque charge pour la séance suivante."],
  blocs: [
    { nom: "Échauffement", ex: [{ n: "Rotations d'épaules", series: "2 × 15", geste: "Bras tendus, cercles amples." }] },
    {
      nom: "Bloc principal",
      ex: [
        { n: "Développé couché", series: "3 × 8 à 12", repos: "2 min", travaille: "Pectoraux, triceps", geste: "Omoplates serrées, barre à la poitrine.", q: "développé couché technique" },
        { n: "Rowing haltère", series: "3 × 10 à 12", repos: "90 s", travaille: "Dos, biceps", q: "rowing haltère technique" },
        { n: "Élévations latérales", series: "3 × 12 à 15", repos: "60 s" },
      ],
    },
  ],
  questions: [{ q: "Combien de poids prendre ?", r: "Celui qui te laisse 1 à 3 répétitions en réserve." }],
  eviter: ["Tricher avec le bassin au développé.", "Rater le repos entre deux séries."],
  note: "Avant de commencer, vérifie que tu es à l'aise avec chaque geste à vide.",
};
