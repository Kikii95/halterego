import { describe, expect, it } from "vitest";
import { disquesParCote } from "@/lib/training/disques";

describe("disquesParCote", () => {
  it.each([
    [20, []],
    [60, [20]],
    [82.5, [25, 5, 1.25]],
    [102.5, [25, 15, 1.25]],
    [140, [25, 25, 10]],
    [227.5, [25, 25, 25, 25, 2.5, 1.25]],
  ])("%s kg → %j par côté", (charge, attendu) => {
    const r = disquesParCote(charge);
    expect(r.parCote).toEqual(attendu);
    expect(r.chargeObtenue).toBe(charge);
    expect(r.exacte).toBe(true);
  });

  it("descend à la charge composable la plus proche en dessous", () => {
    const r = disquesParCote(83);
    expect(r.parCote).toEqual([25, 5, 1.25]);
    expect(r.chargeObtenue).toBe(82.5);
    expect(r.exacte).toBe(false);
  });

  it("refuse une charge sous la barre à vide", () => {
    const r = disquesParCote(15);
    expect(r.parCote).toEqual([]);
    expect(r.chargeObtenue).toBe(20);
    expect(r.exacte).toBe(false);
  });
});
