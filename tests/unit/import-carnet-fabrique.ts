import { PROGRAMMES_EMBARQUES } from "@/lib/import/carnet/embarques";
import type { ExCarnet } from "@/lib/import/carnet/types";

// Fabrique de jeux FICTIFS à la forme de l'export du carnet (donnees.js:121-124), sur le modèle du banc
// (design/carnet-muscu/banc/fabriquer.mjs) : « normal » (trois semaines) et « volume » (300 séances, 1 825 repas, 300 produits,
// 450 pesées, 102 séances à proposer). Déterministe, aucune donnée réelle.

export type ExportFictif = Record<string, unknown>;

const MS_JOUR = 86_400_000;
const MS_MINUTE = 60_000;
const DUREE_SEANCE_MIN = 55;
const GRAINE = 7;
const MODULO_PARK_MILLER = 2_147_483_647;
const MULTIPLICATEUR_PARK_MILLER = 16_807;
const AUJOURDHUI = "2026-12-10";
const PASSEES: [string, string, number][] = [
  ["2026-11-23", "jambes", 0],
  ["2026-11-26", "bras", 0],
  ["2026-11-28", "dospecs", 0],
  ["2026-11-30", "jambes", 1],
  ["2026-12-03", "bras", 1],
  ["2026-12-05", "dospecs", 1],
  ["2026-12-08", "jambes", 2],
];
const MENU: [string, string, number, number][] = [
  ["Petit-déj", "Flocons d'avoine, lait, banane", 620, 24],
  ["Midi", "Poulet, riz basmati, haricots verts", 840, 52],
  ["Collation", "Skyr et amandes", 310, 21],
  ["Soir", "Saumon, quinoa, brocolis", 720, 41],
];
const STOCK_BASE: [string, string, string, number | null, number | null, string | null][] = [
  ["Riz basmati", "1 kg", "Féculents", 350, 8, null],
  ["Œufs", "12", "Protéines", 78, 6.3, "œuf"],
  ["Brocolis surgelés", "1 kg", "Fruits & légumes", null, null, null],
  ["Whey vanille", "1 kg", "Snacks & boissons", 380, 78, null],
];

export function fabriquerGraine(depart: number = GRAINE): () => number {
  let graine = depart;
  return () => {
    graine = (graine * MULTIPLICATEUR_PARK_MILLER) % MODULO_PARK_MILLER;
    return graine / MODULO_PARK_MILLER;
  };
}

const ms = (jour: string, heure: string) => Date.parse(`${jour}T${heure}:00+01:00`);
const jourApres = (jour: string, n: number) =>
  new Date(Date.parse(`${jour}T12:00:00Z`) + n * MS_JOUR).toISOString().slice(0, 10);

function series(e: ExCarnet, semaine: number, hasard: () => number, partiel?: number) {
  if (e.chk) return [{ done: true }];
  const kg = (e.kg ?? 0) + (e.kg ? semaine * (e.kg >= 20 ? 2.5 : 1) : 0);
  const n = partiel ?? e.s ?? 1;
  return Array.from({ length: n }, (_, k) => ({
    kg,
    reps: Math.max((e.lo ?? 1) - 1, (e.hi ?? 1) - k - Math.floor(hasard() * 3)),
    done: true,
  }));
}

export function fabriquerSeance(
  jour: string,
  cle: string,
  semaine: number,
  hasard: () => number,
  variante = false,
) {
  const programme = PROGRAMMES_EMBARQUES.find((p) => p.cle === cle);
  const sets: Record<string, unknown> = {};
  const swap: Record<string, boolean> = {};
  for (const el of programme?.ex ?? []) {
    if (!("id" in el)) continue;
    const prendreVariante = variante && el.alt !== undefined;
    const e = prendreVariante && el.alt ? ({ ...el, ...el.alt } as ExCarnet) : el;
    if (prendreVariante) swap[el.id] = true;
    sets[e.id] = series(e, semaine, hasard);
  }
  const start = ms(jour, "18:05");
  return {
    date: jour,
    session: cle,
    start,
    end: start + DUREE_SEANCE_MIN * MS_MINUTE,
    done: true,
    sets,
    notes: "",
    swap,
  };
}

function fiche(i: number) {
  return {
    titre: `Séance fictive n° ${i + 1}`,
    pour: "Ami fictif",
    duree: "45 min",
    blocs: [
      {
        nom: "Bloc",
        ex: [{ n: `Exercice ${i + 1}`, series: "3 × 10", repos: "60 s", q: `exercice ${i + 1}` }],
      },
    ],
    creeA: jourApres("2026-09-01", i),
  };
}

function repasDuJour(jour: string, i: number) {
  return MENU.map(([slot, name, kcal, prot], k) => {
    const ts = ms(jour, ["08:00", "12:30", "16:30", "20:00"][k] ?? "12:00") + k;
    return { id: `m${ts}`, date: jour, name, kcal: kcal + ((i * 37) % 90) - 40, prot, slot, ts };
  });
}

function fabriquer(
  nSeances: number,
  nJoursRepas: number,
  nProduits: number,
  nPesees: number,
  nFiches: number,
): ExportFictif {
  const hasard = fabriquerGraine();
  const cles = ["jambes", "bras", "dospecs"];
  const logs: Record<string, unknown> = {};
  const debut = nSeances > PASSEES.length ? "2024-08-01" : null;
  for (let i = 0; i < nSeances; i++) {
    const [jour, cle, semaine] = debut
      ? [jourApres(debut, i * 3), cles[i % 3] ?? "bras", Math.floor(i / 9) % 6]
      : (PASSEES[i] as [string, string, number]);
    logs[`${jour}_${cle}`] = fabriquerSeance(jour, cle, semaine, hasard, i % 5 === 4);
  }
  const jours = Array.from({ length: nJoursRepas }, (_, i) =>
    jourApres(AUJOURDHUI, i - nJoursRepas),
  );
  const stock = Array.from({ length: nProduits }, (_, i) => {
    const [name, qty, cat, kcal, prot, unit] = STOCK_BASE[
      i % STOCK_BASE.length
    ] as (typeof STOCK_BASE)[number];
    return {
      id: `s${i + 1}`,
      name: nProduits > STOCK_BASE.length ? `${name} ${i + 1}` : name,
      qty,
      cat,
      ...(kcal !== null && { kcal }),
      ...(prot !== null && { prot }),
      ...(unit && { unit }),
    };
  });
  return {
    logs,
    plan: { days: { 1: "jambes", 4: "bras", 6: "dospecs" } },
    meals: jours.flatMap(repasDuJour),
    stock,
    settings: {
      kcal: 2700,
      prot: 130,
      bonus: 200,
      sessions: 3,
      weight: 64,
      height: 180,
      age: 21,
      arm: 31,
    },
    weights: Array.from({ length: nPesees }, (_, i) => {
      const date = jourApres(AUJOURDHUI, i - nPesees);
      return {
        id: `w${date}`,
        date,
        kg: Math.round((63.8 + i * 0.035) * 10) / 10,
        ts: ms(date, "07:30"),
      };
    }),
    programmes: [],
    seances_externes: Array.from({ length: nFiches }, (_, i) => ({
      id: `fiche-${i + 1}`,
      ...fiche(i),
    })),
  };
}

export const jeuNormal = (): ExportFictif => fabriquer(PASSEES.length, 20, 12, 21, 5);
// 1 825 repas = 456 jours × 4 ; jeu « volume » du banc.
export const jeuVolume = (): ExportFictif => fabriquer(300, 456, 300, 450, 102);
