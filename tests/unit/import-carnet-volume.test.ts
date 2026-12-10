import { describe, expect, it } from "vitest";
import { IMPORT_CARNET } from "@/core/constants";
import { convertir } from "@/lib/import/carnet/conversion";
import { lireExport, lireExportTexte } from "@/lib/import/carnet/lecture";
import { jeuVolume } from "./import-carnet-fabrique";

// Jeu « volume » du banc : 300 séances, repas sur 456 jours, 300 produits, 450 pesées, 102 séances à proposer.
const DUREE_MAX_MS = 5_000;

describe("jeu volume", () => {
  const texte = JSON.stringify(jeuVolume());

  it("sous la taille maximale de l'export, et lu en entier", () => {
    expect(new TextEncoder().encode(texte).length).toBeLessThan(IMPORT_CARNET.TAILLE_MAX_OCTETS);
    const lu = lireExportTexte(texte);
    expect(lu.logs).toHaveLength(300);
    expect(lu.meals).toHaveLength(1824);
    expect(lu.stock).toHaveLength(300);
    expect(lu.weights).toHaveLength(450);
    expect(lu.fiches).toHaveLength(102);
    expect(Object.values(lu.ecarts.collections).every((n) => n === 0)).toBe(true);
  });

  it("lecture et conversion en moins de cinq secondes ; deux passages donnent les mêmes lignes", () => {
    const debut = performance.now();
    const premier = convertir(lireExportTexte(texte));
    const duree = performance.now() - debut;
    console.info(
      `[import-carnet] jeu volume : lecture + conversion en ${duree.toFixed(0)} ms, ${premier.series.length} séries, ${premier.repas.length} repas`,
    );
    expect(duree).toBeLessThan(DUREE_MAX_MS);
    const second = convertir(lireExportTexte(texte));
    expect(JSON.stringify(second)).toBe(JSON.stringify(premier));
    expect(new Set(premier.series.map((s) => s.id)).size).toBe(premier.series.length);
    expect(new Set(premier.repas.map((r) => r.id)).size).toBe(premier.repas.length);
  });

  it("comptes du rapport = lignes produites, aucune séance perdue", () => {
    const c = convertir(lireExport(jeuVolume()));
    expect(c.rapport.comptes).toMatchObject({
      seances: 300,
      repas: 1824,
      stock: 300,
      pesees: 450,
      seancesAProposer: 102,
    });
    expect(c.rapport.comptes.series).toBe(c.series.length);
    expect(c.series.length).toBeGreaterThan(300 * 10);
    expect(
      c.rapport.ecartes.every((e) => e.collection === "logs" || e.collection === "stock"),
    ).toBe(true);
  });
});
