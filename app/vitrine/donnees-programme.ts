import { CATALOGUE, PROGRAMMES, type Exercice, type Programme } from "@/lib/training";

// Programmes et exercices d'exemple de l'éditeur, pour les captures de la vitrine ; rien n'est écrit en base.

const PLANCHE: Exercice = { id: "perso-planche-lestee", nom: "Planche lestée", primaires: ["abdominaux"], secondaires: ["epaules"], materiel: "poids-du-corps", polyarticulaire: false, unite: "s" };
const VELO: Exercice = { id: "perso-velo-echauffement", nom: "Vélo : échauffement 5 min", primaires: [], secondaires: [], materiel: "autre", polyarticulaire: false, aCocher: true };
const PRESSE: Exercice = { id: "perso-presse-unilaterale", nom: "Presse unilatérale", primaires: ["quadriceps"], secondaires: ["fessiers"], materiel: "machine", polyarticulaire: true };

export const EXERCICES_VITRINE: Exercice[] = [...CATALOGUE, PLANCHE, VELO, PRESSE];

export const PROGRAMME_PERSO_VITRINE: Programme = {
  id: "perso-haut-bas",
  nom: "Haut / bas",
  description: "Quatre séances : le haut du corps deux fois, les jambes deux fois.",
  seancesParSemaine: 4,
  jours: [
    {
      id: "haut",
      nom: "Haut du corps",
      creneaux: [
        { exerciceId: VELO.id, series: 1, repsMin: 1, repsMax: 1 },
        { exerciceId: "developpe-couche", series: 4, repsMin: 6, repsMax: 10, reposS: 150, chargeDepartKg: 60, zone: "Banc", consigne: "Omoplates serrées." },
        { exerciceId: "curl-incline", series: 3, repsMin: 10, repsMax: 12, superset: "A", reposS: 0 },
        { exerciceId: "extension-nuque-haltere", series: 3, repsMin: 10, repsMax: 12, superset: "B", variante: { exerciceId: "extension-poulie", repsMin: 10, repsMax: 15 } },
        { exerciceId: PLANCHE.id, series: 3, repsMin: 30, repsMax: 60 },
      ],
      maison: [
        { exerciceId: "pompes", series: 4, repsMin: 8, repsMax: 15, reposS: 90, consigne: "Pieds sur la chaise pour durcir." },
        { exerciceId: "tractions", series: 3, repsMin: 5, repsMax: 10, variante: { exerciceId: "pompes", repsMin: 10, repsMax: 20 } },
        { exerciceId: PLANCHE.id, series: 3, repsMin: 30, repsMax: 60 },
      ],
    },
    { id: "bas", nom: "Jambes", creneaux: [{ exerciceId: "squat", series: 4, repsMin: 6, repsMax: 10 }, { exerciceId: PRESSE.id, series: 3, repsMin: 10, repsMax: 15 }] },
  ],
};

export const PROGRAMMES_VITRINE: Programme[] = [PROGRAMME_PERSO_VITRINE, ...PROGRAMMES];
