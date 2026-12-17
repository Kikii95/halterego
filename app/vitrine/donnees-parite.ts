import { catalogueAvec, type Creneau, type Exercice, type JourProgramme } from "@/lib/training";

// Une journée d'exemple qui réunit ce que le carnet sait faire : case à cocher, zones, superset, variante « poste pris »,
// repos réglé, consigne et lien du geste, exercice en secondes. Pour les captures de la vitrine ; rien n'est écrit en base.

const ECHAUFFEMENT: Exercice = {
  id: "perso-echauffement",
  nom: "Échauffement : course 5 min",
  primaires: [],
  secondaires: [],
  materiel: "autre",
  polyarticulaire: false,
  aCocher: true,
};

export const CATALOGUE_PARITE = catalogueAvec([ECHAUFFEMENT]);

const creneau = (exerciceId: string, extra: Partial<Creneau>): Creneau => ({ exerciceId, series: 3, repsMin: 8, repsMax: 12, ...extra });

export const JOUR_PARITE: JourProgramme = {
  id: "demo",
  nom: "Jambes + bras",
  creneaux: [
    creneau(ECHAUFFEMENT.id, { series: 1, repsMin: 1, repsMax: 1, zone: "Échauffement", sousTitre: "10 km/h", consigne: "Puis 1 série légère du premier exo." }),
    creneau("squat", {
      series: 4,
      repsMin: 6,
      repsMax: 10,
      reposS: 120,
      chargeDepartKg: 30,
      zone: "Cage à squat",
      consigne: "Cuisses parallèles, dos gainé. Garde 2-3 reps en réserve.",
      geste: "squat barre exercice",
      variante: { exerciceId: "squat-bulgare", repsMin: 10, repsMax: 15, consigne: "Variante si la cage est prise." },
    }),
    creneau("curl-incline", { zone: "Zone haltères + banc", superset: "A", reposS: 0, repsMin: 10, repsMax: 12, consigne: "Banc à 45°, bras pendants. Enchaîne direct sur l'extension nuque." }),
    creneau("extension-nuque-haltere", { superset: "B", reposS: 75, repsMin: 10, repsMax: 12, consigne: "Coudes serrés. Repos après le duo." }),
    creneau("gainage-planche", { series: 3, repsMin: 30, repsMax: 60, reposS: 45, zone: "Au sol" }),
  ],
};

// Une journée avec une version maison (sol, chaise, sac à dos) et la même sans : les trois états de l'interrupteur.
export const JOUR_AVEC_MAISON: JourProgramme = {
  id: "haut-demo",
  nom: "Haut du corps",
  creneaux: [creneau("developpe-couche", { series: 4, repsMin: 6, repsMax: 10, chargeDepartKg: 60 }), creneau("curl-incline", {})],
  maison: [
    creneau("pompes", { series: 4, repsMin: 8, repsMax: 15, consigne: "Pieds sur la chaise pour durcir." }),
    creneau("tractions", { series: 3, repsMin: 5, repsMax: 10 }),
    creneau("gainage-planche", { repsMin: 30, repsMax: 60 }),
  ],
};
