import { describe, expect, it } from "vitest";
import { ACCOUNT } from "@/core/constants";
import { hashSetupToken, isSetupUsable, newSetupToken } from "@/lib/server/setup-token";

describe("lien de premiere connexion (ADR-0002)", () => {
  const now = new Date("2026-10-20T08:00:00Z");

  it("garde l'empreinte du jeton, jamais le jeton", () => {
    const setup = newSetupToken(now);
    expect(setup.hash).toBe(hashSetupToken(setup.token));
    expect(setup.hash).not.toContain(setup.token);
    expect(setup.hash).toMatch(/^[0-9a-f]{64}$/);
  });

  it("produit un jeton different a chaque appel", () => {
    expect(newSetupToken(now).token).not.toBe(newSetupToken(now).token);
  });

  it("expire apres 7 jours", () => {
    const { expiresAt } = newSetupToken(now);
    expect(expiresAt.getTime() - now.getTime()).toBe(ACCOUNT.SETUP_TTL_MS);
    expect(isSetupUsable(expiresAt, new Date(expiresAt.getTime() - 1))).toBe(true);
    expect(isSetupUsable(expiresAt, expiresAt)).toBe(false);
  });

  it("refuse un compte sans lien", () => {
    expect(isSetupUsable(null, now)).toBe(false);
  });
});
