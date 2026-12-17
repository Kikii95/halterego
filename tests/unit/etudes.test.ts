import { describe, expect, it } from "vitest";
import {
  ANCRE_REGLE,
  ANCRE_REPERES,
  ANCRE_SEANCES,
  REGLE_FOURCHETTE,
  SECTIONS_ETUDES,
  SOURCES,
} from "@/content/etudes";

const NB_SECTIONS = 10;
const NB_SOURCES = 27;
const ORDRE_CARNET = [
  "surplus",
  "prot",
  "volume",
  "freq",
  "echec",
  "charge",
  "tempo",
  "repos",
  "superset",
  "complements",
];
// Sections du carnet sans aucune source : liste nommée, justifiée ici. Vide : les 10 sections en citent.
const SECTIONS_SANS_SOURCE: Record<string, string> = {};
const LIEN_HTTPS = /^https:\/\/[^\s/]+\.[^\s/]+(\/\S*)?$/;
const DOI = /^10\.\d{4,9}\/\S+$/;

describe("dossier d'études", () => {
  it("porte les 10 sections du carnet dans l'ordre", () => {
    expect(SECTIONS_ETUDES).toHaveLength(NB_SECTIONS);
    expect(SECTIONS_ETUDES.map((s) => s.id)).toEqual(ORDRE_CARNET);
  });

  it("a des ids et des ancres uniques, sans collision avec les ancres du carnet", () => {
    const ids = SECTIONS_ETUDES.map((s) => s.id);
    const ancres = SECTIONS_ETUDES.map((s) => s.ancre);
    expect(new Set(ids).size).toBe(ids.length);
    expect(new Set(ancres).size).toBe(ancres.length);
    for (const reservee of [ANCRE_REPERES, ANCRE_REGLE, ANCRE_SEANCES]) {
      expect(ancres).not.toContain(reservee);
    }
    expect(REGLE_FOURCHETTE.ancre).toBe(ANCRE_REGLE);
  });

  it("donne à chaque section un texte, un repère chiffré et au moins une source", () => {
    for (const s of SECTIONS_ETUDES) {
      expect(s.paragraphes.length, s.id).toBeGreaterThan(0);
      expect(s.reperes.lignes.length, s.id).toBeGreaterThan(0);
      for (const l of s.reperes.lignes) {
        expect(l.cellules.length + 1, s.id).toBe(s.reperes.colonnes.length);
      }
      for (const l of s.reperesSecondaires?.tableau.lignes ?? []) {
        expect(l.cellules.length, s.id).toBe(s.reperesSecondaires?.tableau.colonnes.length);
      }
      if (s.id in SECTIONS_SANS_SOURCE) continue;
      expect(s.sources.length, s.id).toBeGreaterThan(0);
    }
  });

  it("cite dans le texte uniquement des sources de la section", () => {
    for (const s of SECTIONS_ETUDES) {
      const citees = [...s.paragraphes.join(" ").matchAll(/\[(\d+)\]/g)].map((m) => Number(m[1]));
      expect(citees.sort(), s.id).toEqual(s.sources.map((x) => x.numero).sort());
    }
  });

  it("liste les 27 sources avec des liens https bien formés ou des DOI", () => {
    expect(SOURCES).toHaveLength(NB_SOURCES);
    for (const src of SOURCES) {
      expect(src.auteurs.length > 0 || src.annee !== null, String(src.numero)).toBe(true);
      expect(src.titre.length, String(src.numero)).toBeGreaterThan(0);
      expect(LIEN_HTTPS.test(src.lien) || DOI.test(src.lien), src.lien).toBe(true);
    }
  });

  it("rejette un lien mal formé (le contrôle échouerait si la logique était cassée)", () => {
    for (const mauvais of ["http://pubmed.ncbi.nlm.nih.gov/1/", "pubmed", "https://", "10.12/x"]) {
      expect(LIEN_HTTPS.test(mauvais) || DOI.test(mauvais), mauvais).toBe(false);
    }
  });
});
