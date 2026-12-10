import { IMPORT_CARNET_CONVERSION } from "@/core/constants";
import { lireFiche, type Fiche } from "@/lib/propositions/fiche";
import {
  estObjet,
  identifiant,
  jourValide,
  liste,
  nombreOuNull,
  positifOuNull,
  sansDoublons,
  texteOuNull,
} from "./lecture-base";
import type { Ecarts, PeseeLue, ProduitLu, RepasLu, ReglagesLus } from "./types";

// Repas, stock, pesées, réglages et séances à proposer : lecture tolérante, l'illisible est écarté et compté.

function repasLu(m: unknown): RepasLu | null {
  if (!estObjet(m)) return null;
  const id = identifiant(m.id);
  const kcal = positifOuNull(m.kcal);
  if (!id || kcal === null || !jourValide(m.date)) return null;
  return {
    id,
    date: m.date,
    nom: texteOuNull(m.name) ?? IMPORT_CARNET_CONVERSION.NOM_REPAS_DEFAUT,
    kcal,
    proteines: positifOuNull(m.prot) ?? 0,
    slot: texteOuNull(m.slot),
    ts: positifOuNull(m.ts),
  };
}

export function lireRepas(brut: unknown, ecarts: Ecarts): RepasLu[] {
  const bruts = liste(brut);
  const gardes = sansDoublons(bruts.map(repasLu).filter((m): m is RepasLu => m !== null));
  ecarts.collections.meals += bruts.length - gardes.length;
  return gardes;
}

function produitLu(p: unknown): ProduitLu | null {
  if (!estObjet(p)) return null;
  const id = identifiant(p.id);
  const nom = texteOuNull(p.name);
  if (!id || !nom) return null;
  const quantite = typeof p.qty === "number" ? String(p.qty) : (texteOuNull(p.qty) ?? "");
  return {
    id,
    nom,
    quantite,
    categorie: texteOuNull(p.cat),
    kcal: positifOuNull(p.kcal),
    proteines: positifOuNull(p.prot),
    unite: texteOuNull(p.unit),
  };
}

export function lireStock(brut: unknown, ecarts: Ecarts): ProduitLu[] {
  const bruts = liste(brut);
  const gardes = sansDoublons(bruts.map(produitLu).filter((p): p is ProduitLu => p !== null));
  ecarts.collections.stock += bruts.length - gardes.length;
  return gardes;
}

// Une pesée par jour : en cas de doublon, la dernière du tableau gagne (le carnet écrit `weights/w<date>`).
export function lirePesees(brut: unknown, ecarts: Ecarts): PeseeLue[] {
  const bruts = liste(brut);
  const parJour = new Map<string, PeseeLue>();
  for (const p of bruts) {
    if (!estObjet(p) || !jourValide(p.date)) continue;
    const kg = nombreOuNull(p.kg);
    if (kg !== null && kg > 0) parJour.set(p.date, { date: p.date, kg });
  }
  ecarts.collections.weights += bruts.length - parJour.size;
  return [...parJour.values()].sort((a, b) => a.date.localeCompare(b.date));
}

function reglage(v: unknown): number | null {
  const n = nombreOuNull(v);
  return n !== null && n > 0 ? n : null;
}

export function lireReglages(brut: unknown): ReglagesLus {
  const s = estObjet(brut) ? brut : {};
  return {
    kcal: reglage(s.kcal),
    prot: reglage(s.prot),
    bonus: positifOuNull(s.bonus),
    arm: reglage(s.arm),
    sessions: reglage(s.sessions),
  };
}

// Séances à proposer : une fiche lisible a un identifiant, un titre et une liste de blocs.
export function lireFichesExternes(brut: unknown, ecarts: Ecarts): Fiche[] {
  const bruts = liste(brut);
  const fiches: Fiche[] = [];
  const vus = new Set<string>();
  for (const doc of bruts) {
    const id = estObjet(doc) ? identifiant(doc.id) : null;
    if (!estObjet(doc) || !id || vus.has(id)) continue;
    const fiche = lireFiche({ ...doc, id });
    if (!fiche) continue;
    vus.add(id);
    ecarts.blocsDeFicheEcartes += fiche.ecartes;
    fiches.push(fiche);
  }
  ecarts.collections.seances_externes += bruts.length - fiches.length;
  return fiches;
}
