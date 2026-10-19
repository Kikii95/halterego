import { beforeAll, vi } from "vitest";

// Regime "zero reseau" pour la suite bloquante : tout appel fetch reel echoue bruyamment.
// Les tests d'import passent des fixtures locales, jamais le fetch global.
beforeAll(() => {
  vi.stubGlobal("fetch", () => {
    throw new Error("RESEAU INTERDIT dans la suite de tests — utiliser une fixture locale.");
  });
});
