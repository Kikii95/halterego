import { describe, expect, it } from "vitest";
import { ISSUE_REGLAGE } from "@/core/constants";
import { convertir } from "@/lib/import/carnet/conversion";
import { lireExport } from "@/lib/import/carnet/lecture";
import {
  bilanAjoutes,
  libelleCible,
  libelleCollection,
  libelleIssue,
  lignesComptes,
  phraseSource,
  totalDe,
} from "@/lib/import/ecran-rapport";
import { jeuNormal } from "./import-carnet-fabrique";

const espaces = (t: string): string => t.replace(/\s/g, " ");
const rapport = convertir(lireExport(jeuNormal()), { portee: "compte-fictif" }).rapport;

describe("comptes du rapport", () => {
  it("une ligne par table, dans l'ordre de l'écran, avec le total du rapport", () => {
    const lignes = lignesComptes(rapport.comptes);
    expect(lignes).toHaveLength(9);
    expect(lignes[0]).toMatchObject({ cle: "journees", libelle: "Journées de programme", total: rapport.comptes.journees, ajoutes: null });
    expect(lignes.find((l) => l.cle === "repas")?.total).toBe(rapport.comptes.repas);
  });

  it("après un import, chaque ligne porte ses créés et ses déjà-là", () => {
    const crees = { ...rapport.comptes, repas: 0 };
    const existants = { ...rapport.comptes, journees: 0, repas: rapport.comptes.repas };
    const repas = lignesComptes(rapport.comptes, crees, existants).find((l) => l.cle === "repas");
    expect(repas).toMatchObject({ ajoutes: 0, existants: rapport.comptes.repas });
  });

  it("un second import : « 0 ajouté » sans alarme", () => {
    const rien = lignesComptes(rapport.comptes).reduce((acc, l) => ({ ...acc, [l.cle]: 0 }), {} as typeof rapport.comptes);
    expect(totalDe(rien)).toBe(0);
    expect(bilanAjoutes(rien)).toBe("0 ajouté : tout était déjà là.");
  });

  it("un premier import compte les lignes ajoutées au pluriel", () => {
    expect(espaces(bilanAjoutes(rapport.comptes))).toMatch(/^[\d ]+ lignes ajoutées\.$/);
  });

  it("nomme les collections du carnet, et garde le nom brut d'une collection inconnue", () => {
    expect(libelleCollection("seances_externes")).toBe("Séances à proposer");
    expect(libelleCollection("meals")).toBe("Repas");
    expect(libelleCollection("autre")).toBe("autre");
  });

  it("dit d'où viennent les programmes", () => {
    expect(phraseSource("export")).toContain("dans ton fichier");
    expect(phraseSource("embarques")).toContain("trois séances types");
  });
});

describe("réglages", () => {
  it("chaque issue de chaque réglage a un libellé distinct, sans ton d'alarme", () => {
    for (const reglage of ["tourBras", "cible"] as const) {
      const textes = Object.values(ISSUE_REGLAGE).map((issue) => libelleIssue(reglage, issue));
      expect(new Set(textes).size).toBe(textes.length);
      for (const t of textes) expect(t).not.toMatch(/erreur|échec|impossible/i);
    }
  });

  it("une cible non demandée dit que la cible calculée reste", () => {
    expect(libelleIssue("cible", ISSUE_REGLAGE.NON_DEMANDE)).toContain("cible calculée reste");
  });

  it("écrit la cible du carnet en une ligne, sans les valeurs absentes", () => {
    expect(espaces(libelleCible({ kcal: 2700, proteinesG: 130, bonusKcal: 200 }))).toBe("2 700 kcal · 130 g de protéines · +200 kcal les jours de séance");
    expect(espaces(libelleCible({ kcal: 2700, proteinesG: null, bonusKcal: null }))).toBe("2 700 kcal");
  });
});
