import { describe, expect, it } from "vitest";
import { libelleCible, phraseCibleReglee } from "@/components/bilan/cible-bilan";

describe("libelleCible", () => {
  it("annonce la nouvelle cible avec son écart signé tant que le bilan n'est pas appliqué", () => {
    expect(libelleCible({ applique: false, reglee: false, ecartKcal: 150 })).toBe("Nouvelle cible · +150 kcal");
    expect(libelleCible({ applique: false, reglee: false, ecartKcal: -80 })).toBe("Nouvelle cible · −80 kcal");
  });
  it("dit « en vigueur » une fois le bilan appliqué", () => {
    expect(libelleCible({ applique: true, reglee: false, ecartKcal: 0 })).toBe("Cible en vigueur");
  });
  it("réglée à la main, montre la calculée comme non appliquée, bilan appliqué ou non", () => {
    expect(libelleCible({ applique: false, reglee: true, ecartKcal: 150 })).toBe("Cible calculée · non appliquée");
    expect(libelleCible({ applique: true, reglee: true, ecartKcal: 0 })).toBe("Cible calculée · non appliquée");
  });
});

describe("phraseCibleReglee", () => {
  it("nomme la cible et les protéines réglées, et promet de ne pas y toucher", () => {
    expect(phraseCibleReglee({ kcalManuelle: 2600, proteinesManuellesG: 160 })).toBe(
      "Ta cible reste réglée à la main : 2 600 kcal, 160 g de protéines. Le bilan met à jour la cible calculée, jamais la tienne.",
    );
  });
  it("ne cite que ce qui est réglé", () => {
    expect(phraseCibleReglee({ kcalManuelle: 2600, proteinesManuellesG: null })).toContain("réglée à la main : 2 600 kcal.");
    expect(phraseCibleReglee({ kcalManuelle: null, proteinesManuellesG: 150 })).toContain("réglée à la main : 150 g de protéines.");
  });
});
