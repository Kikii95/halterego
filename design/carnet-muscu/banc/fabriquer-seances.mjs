// Séances à proposer du banc (`seances_externes`, cahier § 3), déterministes, jamais dans la page publiée.
// Jeux : une (le document réel seul), typique (le réel + quatre séances aux champs très variés), volume (le réel, cent
// séances fabriquées et une séance géante qui dépasse 14 000 points de haut en PDF, pour la coupe en plusieurs pages).
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ICI = dirname(fileURLToPath(import.meta.url));
export const SEANCE_REELLE = JSON.parse(readFileSync(join(ICI, "seance-externe-dos-denteles.json"), "utf8"));
export const ID_REELLE = "dos-denteles";
export const ID_GEANTE = "geante-cent-vingt-exercices";
const SEANCES_VOLUME = 100;
const EXOS_GEANTE = 120;
const MS_JOUR = 86400000;

const TYPIQUES = {
  "jambes-premiere-fois": {
    titre: "Jambes et fessiers : première séance", pour: "Collègue, reprise après une longue pause", duree: "55 min",
    chapeau: "Une séance d'essai pour apprendre les quatre gestes de base, sans courbatures du lendemain.",
    regles: ["Garde deux répétitions en réserve sur chaque série : c'est une séance d'apprentissage.", "Si un geste tire dans le bas du dos, passe au suivant."],
    blocs: [{ nom: "Le bas du corps", ex: [
      { n: "Presse à cuisses", series: "3 × 10 à 12", repos: "90 s", travaille: "Les quadriceps et les fessiers.", geste: "Pieds à largeur de hanches, descends jusqu'à angle droit.", q: "presse à cuisses exécution débutant" },
      { n: "Soulevé de terre jambes tendues, haltères", series: "3 × 10 à 12", repos: "90 s", travaille: "L'arrière des cuisses.", q: "soulevé de terre jambes tendues haltères" },
      { n: "Fentes marchées", series: "2 × 10 par jambe", repos: "75 s" },
      { n: "Mollets debout" },
    ] }],
    eviter: ["Le squat lourd tant que le geste n'est pas acquis"], creeA: "2026-11-02",
  },
  "minimal": { titre: "Gainage express", blocs: [{ ex: [{ n: "Planche" }, { n: "Planche latérale" }] }], creeA: "2026-10-14" },
  "titre-long": {
    titre: "Haut du corps sans matériel, à la maison ou en déplacement, quand la salle est fermée pendant les fêtes de fin d'année",
    pour: "Cousin, deux séances par semaine pendant les vacances, sans aucun matériel disponible", duree: "40 min",
    blocs: [{ nom: "Circuit", ex: [{ n: "Pompes", series: "4 × 8 à 15", repos: "60 s", geste: "Corps gainé, poitrine jusqu'au sol." }, { n: "Rowing inversé sous une table", series: "4 × 8 à 12", repos: "60 s", q: "rowing inversé table maison" }] }],
    questions: [{ q: "« Combien de temps avant de voir un résultat ? »", r: "Quatre à six semaines de régularité pour le sentir, un peu plus pour le voir." }],
    note: "À reprendre en salle dès la réouverture.", creeA: Date.parse("2026-12-01T10:00:00Z"),
  },
  "sans-date": { titre: "Épaules saines", pour: "Ami, épaule raide", blocs: [{ nom: "Mobilité", ex: [{ n: "Face pull", series: "3 × 15", repos: "45 s", q: "face pull corde" }] }] },
};

export function seancesTypiques(ecrire) {
  ecrire("seances_externes", ID_REELLE, SEANCE_REELLE);
  for (const [id, doc] of Object.entries(TYPIQUES)) ecrire("seances_externes", id, doc);
}

export function seanceUnique(ecrire) { ecrire("seances_externes", ID_REELLE, SEANCE_REELLE); }

const MUSCLES = ["dos", "jambes", "épaules", "bras", "pecs", "fessiers", "abdos", "mollets"];
const POUR = ["Amie, débutante", "Collègue, reprise", "Frère, prise de masse", "Voisin, mal de dos", "Amie, focus fessiers", "Cousine, course à pied en plus"];

function seanceFabriquee(i) {
  const muscle = MUSCLES[i % MUSCLES.length], exos = 3 + (i % 6);
  return {
    titre: `Séance ${muscle} n° ${i + 1}`, pour: POUR[i % POUR.length], duree: `${45 + (i % 4) * 15} min`,
    chapeau: `Séance ${muscle} préparée pour une demande ponctuelle.`,
    blocs: [{ nom: "Bloc principal", ex: Array.from({ length: exos }, (_, k) => ({ n: `Exercice ${k + 1} pour ${muscle}`, series: `${3 + (k % 2)} × 8 à 12`, repos: "75 s", q: `${muscle} exercice ${k + 1}` })) }],
    creeA: new Date(Date.parse("2026-12-09T12:00:00Z") - i * 3 * MS_JOUR).toISOString().slice(0, 10),
  };
}

export function seancesVolume(ecrire) {
  ecrire("seances_externes", ID_REELLE, SEANCE_REELLE);
  for (let i = 0; i < SEANCES_VOLUME; i++) ecrire("seances_externes", `fabriquee-${String(i + 1).padStart(3, "0")}`, seanceFabriquee(i));
  const ex = Array.from({ length: EXOS_GEANTE }, (_, k) => ({ n: `Exercice ${k + 1}`, series: "3 × 10 à 12", repos: "60 s", travaille: "Un muscle, puis le suivant.", geste: "Geste contrôlé, amplitude complète, sans élan.", q: `exercice ${k + 1}` }));
  ecrire("seances_externes", ID_GEANTE, { titre: "Séance géante de contrôle", duree: "très long", blocs: [{ nom: "Première moitié", ex: ex.slice(0, EXOS_GEANTE / 2) }, { nom: "Seconde moitié", ex: ex.slice(EXOS_GEANTE / 2) }], creeA: "2020-01-01" });
}
