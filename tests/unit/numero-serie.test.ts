import { describe, expect, it } from "vitest";
import { prochainNumero } from "@/components/seance/numero-serie";

describe("prochainNumero", () => {
  it("commence à 1 sur un exercice sans série", () => {
    expect(prochainNumero([])).toBe(1);
  });
  it("retirer la dernière série puis en ajouter une donne un numéro continu", () => {
    const avant = [{ numero: 1 }, { numero: 2 }, { numero: 3 }];
    const sans = avant.slice(0, -1);
    expect(prochainNumero(sans)).toBe(3);
  });
  it("après le retrait d'une série du milieu, ne reprend jamais un numéro existant", () => {
    expect(prochainNumero([{ numero: 1 }, { numero: 3 }])).toBe(4);
  });
});
