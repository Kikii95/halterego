import type { ExCarnet, ProgrammeCarnet } from "./types";

// Les trois programmes embarqués du carnet (design/carnet-muscu/src/js/programmes.js:1-47), recopiés tels quels :
// la page s'y rabat quand la collection `programmes` est vide ou illisible, l'import fait de même (ADR-0005 § 8).
// Les identifiants ne se renomment jamais : l'historique des séances les cite.

const ECHAUFFEMENT: ExCarnet = {
  id: "warm",
  n: "Échauffement : course 5 min",
  chk: true,
  sub: "10 km/h",
  tip: "Puis 1 série légère du premier exo.",
};
const CARDIO: ExCarnet = {
  id: "cardio",
  n: "Cardio 15 min",
  chk: true,
  sub: "escalier vitesse 5 ou tapis incliné",
  tip: "Rythme où tu peux parler. Collation en plus ce jour-là.",
};

// prettier-ignore
export const PROGRAMMES_EMBARQUES: readonly ProgrammeCarnet[] = [
  { cle: "dospecs", name: "Haut A · Pecs", ordre: 1, ex: [{ z: "Échauffement" }, ECHAUFFEMENT, { z: "Zone haltères + banc" },
    { id: "dc", n: "Développé couché haltères", g: "Pecs", s: 4, lo: 6, hi: 10, kg: 12, rest: 120, q: "développé couché haltères exercice", tip: "Priorité pecs. Omoplates serrées, pieds au sol, garde 2-3 reps en réserve." },
    { id: "di", n: "Développé incliné haltères", g: "Pecs", s: 3, lo: 8, hi: 12, kg: 10, rest: 90, q: "développé incliné haltères exercice", tip: "Banc à 30°, haut des pecs." },
    { z: "Machines et poulies" },
    { id: "tv", n: "Tirage vertical", g: "Dos", s: 3, lo: 8, hi: 12, kg: 35, rest: 90, q: "tirage vertical poulie haute poitrine exercice", tip: "Tire la barre vers le haut de la poitrine, coudes vers le bas.", alt: { id: "trac", n: "Tractions (assistées si besoin)", lo: 5, hi: 10, kg: 0, q: "tractions pronation exercice", tip: "Variante si la poulie est prise. Machine assistée ou élastique si besoin." } },
    { id: "rowa", n: "Rowing assis poulie basse", g: "Dos", s: 3, lo: 8, hi: 12, kg: 30, rest: 90, q: "rowing assis poulie basse exercice", tip: "Dos droit, tire vers le nombril, serre les omoplates.", alt: { id: "row1", n: "Rowing haltère un bras", kg: 12, q: "rowing haltère un bras banc exercice", tip: "Variante si la poulie est prise. Tire le coude vers la hanche." } },
    { id: "pec", n: "Pec deck (butterfly)", g: "Pecs", s: 3, lo: 12, hi: 15, kg: 25, rest: 60, q: "pec deck butterfly machine exercice", tip: "Coudes légèrement fléchis, serre 1 s bras joints.", alt: { id: "ecart", n: "Écarté couché haltères", kg: 8, q: "écarté couché haltères pectoraux exercice", tip: "Variante si la machine est prise. Coudes légèrement fléchis, grande amplitude." } },
    { id: "poul", n: "Extension triceps corde", g: "Triceps", s: 3, lo: 8, hi: 12, kg: 10, rest: 60, q: "extension triceps poulie haute corde exercice", tip: "Coudes fixes collés au corps, écarte la corde en bas.", alt: { id: "nuque", n: "Extension nuque haltère", lo: 10, hi: 12, kg: 8, q: "extension triceps nuque haltère assis exercice", tip: "Variante si la poulie est prise. 1 haltère à 2 mains, coudes serrés." } },
    { id: "curlp", n: "Curl poulie basse", g: "Biceps", s: 2, lo: 10, hi: 12, kg: 10, rest: 60, q: "curl biceps poulie basse barre exercice", tip: "Tension constante. Coudes collés au corps, rappel biceps.", alt: { id: "curl", n: "Curl haltères debout", kg: 6, q: "curl haltères debout biceps exercice", tip: "Variante si la poulie est prise." } },
    { id: "face", n: "Face pull", g: "Épaules", s: 2, lo: 12, hi: 15, kg: 10, rest: 60, q: "face pull poulie corde exercice", tip: "Corde vers le front, coudes hauts. Arrière d'épaule et posture.", alt: { id: "ois", n: "Oiseau haltères", kg: 4, lo: 10, hi: 15, q: "oiseau haltères buste penché deltoïde postérieur exercice", tip: "Variante si la poulie est prise. Buste penché, ouvre vers l'extérieur." } },
    { z: "Cardio" }, CARDIO] },
  { cle: "jambes", name: "Jambes + Pecs", ordre: 3, ex: [{ z: "Échauffement" }, ECHAUFFEMENT, { z: "Banc + haltères" },
    { id: "di", n: "Développé incliné haltères", g: "Pecs", s: 3, lo: 8, hi: 12, kg: 10, rest: 90, q: "développé incliné haltères exercice", tip: "Haut des pecs, banc à 30°. En premier tant que tu es frais." },
    { id: "pomp", n: "Pompes", g: "Pecs", s: 3, lo: 8, hi: 15, kg: 0, rest: 75, q: "pompes exercice pectoraux", tip: "Corps gainé, poitrine au ras du sol. Trop facile → pieds surélevés sur le banc." },
    { z: "Cage à squat" },
    { id: "squat", n: "Squat barre", g: "Quadriceps", s: 4, lo: 6, hi: 10, kg: 30, rest: 120, q: "squat barre exercice", tip: "Cuisses parallèles, dos gainé. Garde 2-3 reps en réserve.", alt: { id: "gob", n: "Squat gobelet haltère", lo: 10, hi: 15, kg: 16, q: "goblet squat haltère exercice", tip: "Variante si la cage est prise. Haltère contre la poitrine, descends bas." } },
    { id: "rdl", n: "Soulevé de terre roumain barre", g: "Ischios / fessiers", s: 3, lo: 8, hi: 12, kg: 30, rest: 90, q: "soulevé de terre roumain barre exercice", tip: "Même cage que le squat. Jambes presque tendues, dos plat, barre le long des cuisses." },
    { z: "Machines" },
    { id: "presse", n: "Presse à cuisses", g: "Quadriceps", s: 3, lo: 10, hi: 12, kg: 60, rest: 90, q: "presse à cuisses exercice", tip: "Ne verrouille pas les genoux en haut." },
    { id: "lcurl", n: "Leg curl", g: "Ischios / fessiers", s: 3, lo: 10, hi: 15, kg: 25, rest: 60, q: "leg curl machine ischios exercice", tip: "Descente lente." },
    { id: "add", n: "Machine adducteur", g: "Ischios / fessiers", ss: "A", s: 2, lo: 12, hi: 15, kg: 30, rest: 0, q: "machine adducteur cuisses exercice", tip: "Intérieur des cuisses. Enchaîne direct sur l'abducteur." },
    { id: "abd", n: "Machine abducteur", g: "Ischios / fessiers", ss: "B", s: 2, lo: 12, hi: 15, kg: 30, rest: 60, q: "machine abducteur moyen fessier exercice", tip: "Extérieur de la hanche, buste légèrement penché en avant. Repos après le duo." },
    { id: "mol", n: "Mollets debout", g: "Mollets", s: 3, lo: 12, hi: 15, kg: 30, rest: 45, q: "extension mollets debout machine exercice", tip: "Amplitude complète, pause en bas." },
    { z: "Cardio" }, CARDIO] },
  { cle: "bras", name: "Haut B · Bras", ordre: 2, ex: [{ z: "Échauffement" }, ECHAUFFEMENT, { z: "Zone haltères + banc" },
    { id: "dev", n: "Développé épaules assis", g: "Épaules", s: 4, lo: 6, hi: 10, kg: 8, rest: 90, q: "développé épaules haltères assis exercice", tip: "Point faible : exo prioritaire, garde 2-3 reps en réserve." },
    { id: "row1", n: "Rowing haltère un bras", g: "Dos", s: 3, lo: 8, hi: 12, kg: 12, rest: 60, q: "rowing haltère un bras banc exercice", tip: "Main et genou sur le banc, tire le coude vers la hanche." },
    { id: "incl", n: "Curl incliné", g: "Biceps", ss: "A", s: 3, lo: 10, hi: 12, kg: 6, rest: 0, q: "curl incliné haltères banc exercice", tip: "Banc à 45°, bras pendants. Enchaîne direct sur l'extension nuque." },
    { id: "nuque", n: "Extension nuque haltère", g: "Triceps", ss: "B", s: 3, lo: 10, hi: 12, kg: 8, rest: 75, q: "extension triceps nuque haltère assis exercice", tip: "1 haltère à 2 mains, coudes serrés. Repos après le duo." },
    { id: "conc", n: "Curl concentré", g: "Biceps", s: 3, lo: 8, hi: 12, kg: 6, rest: 60, q: "curl concentré haltère exercice", tip: "Coude calé contre la cuisse, descente lente." },
    { id: "mart", n: "Curl marteau", g: "Biceps", s: 3, lo: 8, hi: 12, kg: 6, rest: 60, q: "curl marteau haltères exercice", tip: "Prise neutre, pouces vers le haut. Avant-bras aussi." },
    { id: "wrist", n: "Curl poignets", g: "Avant-bras", s: 2, lo: 15, hi: 20, kg: 4, rest: 45, q: "curl poignets haltère avant-bras exercice", tip: "Avant-bras posés sur le banc, seuls les poignets bougent." },
    { z: "Poulies" },
    { id: "latp", n: "Élévations latérales poulie basse", g: "Épaules", s: 3, lo: 12, hi: 15, kg: 2.5, rest: 60, q: "élévation latérale poulie basse un bras exercice", tip: "Un bras à la fois, câble derrière le dos. Tension dès le bas du geste.", alt: { id: "lat", n: "Élévations latérales haltères", kg: 4, q: "élévations latérales haltères exercice", tip: "Variante si la poulie est prise. Aucun balancier." } },
    { id: "tv", n: "Tirage vertical", g: "Dos", s: 3, lo: 8, hi: 12, kg: 35, rest: 90, q: "tirage vertical poulie haute poitrine exercice", tip: "Tire vers le haut de la poitrine, coudes vers le bas.", alt: { id: "trac", n: "Tractions (assistées si besoin)", lo: 5, hi: 10, kg: 0, q: "tractions pronation exercice", tip: "Variante si la poulie est prise. Machine assistée ou élastique si besoin." } },
    { z: "Barres à dips" },
    { id: "dips", n: "Dips", g: "Triceps", s: 3, lo: 6, hi: 12, kg: 0, rest: 90, q: "dips barres parallèles exercice", tip: "Au poids du corps (0 kg). Buste penché en avant = plus de bas des pecs. Ne les saute plus.", alt: { id: "dipsb", n: "Dips sur banc", lo: 12, hi: 20, kg: 0, q: "dips sur banc triceps exercice", tip: "Variante si les barres sont prises. Ne descends pas plus bas que bras à l'horizontale." } },
    { z: "Cardio" }, CARDIO] },
];

// Anciens exercices : plus dans aucun programme, mais l'historique les cite (programmes.js:49-55).
export const ANCIENS_EXERCICES: readonly ExCarnet[] = [
  { id: "ois", n: "Oiseau", g: "Épaules", s: 3, lo: 10, hi: 15 },
  { id: "rev", n: "Curl prise inversée", g: "Avant-bras", s: 2, lo: 10, hi: 12 },
  { id: "lext", n: "Leg extension", g: "Quadriceps", s: 3, lo: 12, hi: 15 },
  { id: "planche", n: "Gainage planche", g: "Abdos", unit: "s", s: 3, lo: 30, hi: 60 },
  { id: "crunch", n: "Crunch", g: "Abdos", s: 3, lo: 15, hi: 20 },
];
