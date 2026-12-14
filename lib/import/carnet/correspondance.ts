import { PROGRAMME_PERSO } from "@/core/constants";

// Correspondance des exercices du carnet avec le catalogue, écrite à la main, une ligne par exercice.
// Jamais de rapprochement par ressemblance de nom. Règle (note-equivalences-repos.md, dossier M-2612-087) : fusion seulement
// si les quatre conditions sont vraies ET connues, sinon l'exercice reste personnel (`carnet-<id>`) :
//   1. même articulation, même action, même position (Maeo 2021, Med Sci Sports Exerc 53:825) ;
//   2. même muscle principal ;
//   3. même type de résistance (Lyons 2010, J Strength Cond Res 24:2984) ;
//   4. charge comparable d'une variante à l'autre (même source).
// Le carnet ne note ni matériel ni position : ils se lisent dans le nom et la consigne (programmes.js). Un exercice du carnet
// sans mention est comparé à l'entrée du catalogue sans mention ; face à des entrées qui se distinguent par la position
// (leg curl assis / allongé), l'inconnue interdit la fusion. À relire par Killian (ADR-0005 « Non vérifié »).

export type Verdict = "fusion" | "a-part";

export interface LigneCorrespondance {
  carnetId: string;
  nomCarnet: string;
  verdict: Verdict;
  catalogueId: string | null;
  raison: string;
}

const fusion = (
  carnetId: string,
  nomCarnet: string,
  catalogueId: string,
  raison: string,
): LigneCorrespondance => ({
  carnetId,
  nomCarnet,
  verdict: "fusion",
  catalogueId,
  raison,
});

const aPart = (carnetId: string, nomCarnet: string, raison: string): LigneCorrespondance => ({
  carnetId,
  nomCarnet,
  verdict: "a-part",
  catalogueId: null,
  raison,
});

export const CORRESPONDANCE: readonly LigneCorrespondance[] = [
  // Trois cas tranchés le 10/12 (equivalences-tranchees.md).
  fusion(
    "rowa",
    "Rowing assis poulie basse",
    "tirage-horizontal",
    "Même action, même muscle principal (dos), poulie des deux côtés.",
  ),
  fusion(
    "poul",
    "Extension triceps corde",
    "extension-poulie",
    "Pushdown poulie haute ; le catalogue sépare déjà l'extension au-dessus de la tête.",
  ),
  aPart(
    "lcurl",
    "Leg curl",
    "Position non notée, le catalogue en a deux (assis, allongé) : Maeo 2021 montre qu'elles ne s'équivalent pas.",
  ),
  // Fusions : action, position, muscle principal et résistance identiques, entrée du catalogue sans équivalent concurrent.
  fusion(
    "dc",
    "Développé couché haltères",
    "developpe-couche-halteres",
    "Même mouvement couché à plat, pectoraux, haltères des deux côtés.",
  ),
  fusion(
    "di",
    "Développé incliné haltères",
    "developpe-incline-halteres",
    "Même mouvement sur banc incliné, pectoraux, haltères des deux côtés.",
  ),
  fusion(
    "tv",
    "Tirage vertical",
    "tirage-vertical",
    "Même tirage poulie haute vers la poitrine, dos, poulie des deux côtés.",
  ),
  fusion(
    "row1",
    "Rowing haltère un bras",
    "rowing-haltere",
    "Même rowing à un bras, main et genou sur le banc, dos, haltère des deux côtés.",
  ),
  fusion(
    "nuque",
    "Extension nuque haltère",
    "extension-nuque-haltere",
    "Même extension au-dessus de la tête avec un haltère à deux mains, triceps.",
  ),
  fusion(
    "curlp",
    "Curl poulie basse",
    "curl-poulie",
    "Même curl à la poulie, biceps, poulie des deux côtés.",
  ),
  fusion(
    "curl",
    "Curl haltères debout",
    "curl-halteres",
    "Même curl debout aux haltères, biceps, haltères des deux côtés.",
  ),
  fusion(
    "face",
    "Face pull",
    "face-pull",
    "Même tirage de la corde vers le front, arrière d'épaule, poulie des deux côtés.",
  ),
  fusion(
    "ois",
    "Oiseau haltères",
    "oiseau",
    "Même oiseau aux haltères buste penché, deltoïde postérieur, haltères des deux côtés.",
  ),
  fusion("pomp", "Pompes", "pompes", "Mêmes pompes au poids du corps, pectoraux."),
  fusion(
    "squat",
    "Squat barre",
    "squat",
    "Squat à la barre sans mention « avant », comme l'entrée sans mention du catalogue (squat-avant est nommé).",
  ),
  fusion(
    "rdl",
    "Soulevé de terre roumain barre",
    "souleve-de-terre-roumain",
    "Même mouvement, jambes presque tendues, ischios et fessiers, barre des deux côtés.",
  ),
  fusion(
    "presse",
    "Presse à cuisses",
    "presse-cuisses",
    "Même presse à cuisses, quadriceps, machine des deux côtés.",
  ),
  fusion("mol", "Mollets debout", "mollets-debout", "Mêmes mollets debout à la machine, mollets."),
  fusion(
    "dev",
    "Développé épaules assis",
    "developpe-halteres-assis",
    "Développé assis aux haltères (le carnet le note dans sa recherche de geste), épaules.",
  ),
  fusion(
    "incl",
    "Curl incliné",
    "curl-incline",
    "Même curl sur banc incliné aux haltères, biceps.",
  ),
  fusion("mart", "Curl marteau", "curl-marteau", "Même curl prise neutre aux haltères, biceps."),
  fusion(
    "wrist",
    "Curl poignets",
    "curl-poignets",
    "Même curl de poignets aux haltères, avant-bras.",
  ),
  fusion(
    "latp",
    "Élévations latérales poulie basse",
    "elevations-laterales-poulie",
    "Mêmes élévations latérales à la poulie, épaules.",
  ),
  fusion(
    "lat",
    "Élévations latérales haltères",
    "elevations-laterales",
    "Mêmes élévations latérales aux haltères, épaules.",
  ),
  fusion(
    "dips",
    "Dips",
    "dips",
    "Mêmes dips aux barres parallèles au poids du corps ; le triceps du carnet est l'un des deux muscles principaux du catalogue.",
  ),
  fusion(
    "lext",
    "Leg extension",
    "leg-extension",
    "Même extension de jambe à la machine, quadriceps.",
  ),
  fusion(
    "planche",
    "Gainage planche",
    "gainage-planche",
    "Même planche tenue en secondes, abdominaux, poids du corps.",
  ),
  // À part : au moins une des quatre conditions est fausse ou inconnue.
  aPart(
    "trac",
    "Tractions (assistées si besoin)",
    "Machine assistée ou élastique possible : résistance et charge non comparables aux tractions au poids du corps.",
  ),
  aPart(
    "pec",
    "Pec deck (butterfly)",
    "Machine guidée ; le catalogue n'a que l'écarté à la poulie (résistance différente).",
  ),
  aPart(
    "ecart",
    "Écarté couché haltères",
    "Haltères couché ; le catalogue n'a que l'écarté à la poulie (résistance différente).",
  ),
  aPart(
    "gob",
    "Squat gobelet haltère",
    "Haltère tenu contre la poitrine ; le catalogue n'a que des squats à la barre (résistance et charge différentes).",
  ),
  aPart("add", "Machine adducteur", "Pas d'entrée adducteurs dans le catalogue."),
  aPart("abd", "Machine abducteur", "Pas d'entrée abducteurs dans le catalogue."),
  aPart(
    "conc",
    "Curl concentré",
    "Coude calé contre la cuisse, assis : pas d'entrée de même position dans le catalogue.",
  ),
  aPart(
    "dipsb",
    "Dips sur banc",
    "Mains derrière sur un banc : position différente des dips aux barres, charge non comparable.",
  ),
  aPart(
    "rev",
    "Curl prise inversée",
    "Prise pronation, pas d'entrée de même action dans le catalogue (le curl poignets est une autre articulation).",
  ),
  aPart("crunch", "Crunch", "Le catalogue n'a que le crunch à la poulie (résistance différente)."),
  aPart(
    "warm",
    "Échauffement : course 5 min",
    "Case à cocher sans charge ni répétitions : le catalogue n'a pas d'équivalent.",
  ),
  aPart(
    "cardio",
    "Cardio 15 min",
    "Case à cocher sans charge ni répétitions : le catalogue n'a pas d'équivalent.",
  ),
];

const PAR_ID: ReadonlyMap<string, LigneCorrespondance> = new Map(
  CORRESPONDANCE.map((l) => [l.carnetId, l]),
);

export interface Resolution {
  // Identifiant écrit dans les séries et les programmes : celui du catalogue, ou `carnet-<id>`.
  exerciceId: string;
  fusionne: boolean;
  // null : exercice absent de la table, gardé à part sans erreur.
  ligne: LigneCorrespondance | null;
}

export function resoudre(carnetId: string): Resolution {
  const ligne = PAR_ID.get(carnetId) ?? null;
  if (ligne?.verdict === "fusion" && ligne.catalogueId) {
    return { exerciceId: ligne.catalogueId, fusionne: true, ligne };
  }
  return { exerciceId: `${PROGRAMME_PERSO.PREFIXE_CARNET}${carnetId}`, fusionne: false, ligne };
}
