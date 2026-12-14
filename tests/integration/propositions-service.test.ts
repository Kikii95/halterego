import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import type { DB } from "@/db/client";

// Séances à proposer sur un vrai Postgres en mémoire : tri, recherche, détail, écriture rejouable, isolation.
const testDb = vi.hoisted(() => ({ db: null as DB | null, close: async () => {} }));
vi.mock("@/db/client", async () => {
  const { makeTestDb } = await import("../helpers/test-db");
  const ctx = await makeTestDb();
  testDb.db = ctx.db;
  testDb.close = ctx.close;
  return { db: ctx.db };
});

const { accountRepository } = await import("@/lib/server/repositories/account.repo");
const service = await import("@/lib/server/services/propositions.service");

const bloc = { nom: "Séance", ex: [{ n: "Squat", series: "3 × 8-12", q: "squat barre" }] };
const fiche = (id: string, titre: string, creeA: string, extra: object = {}) => ({ id, titre, creeA, contenu: { blocs: [bloc], ...extra } });

let moi: string;
let autre: string;

beforeAll(async () => {
  moi = (await accountRepository.create({ email: "moi@example.com", passwordHash: "x" })).id;
  autre = (await accountRepository.create({ email: "autre@example.com", passwordHash: "x" })).id;
  await service.ecrireProposition(moi, fiche("vieille", "Jambes", "2026-10-01T10:00:00Z"));
  await service.ecrireProposition(moi, fiche("recente", "Développé et tirage", "2026-12-01T10:00:00Z", { pour: "Camille" }));
  await service.ecrireProposition(moi, fiche("meme-jour", "Abdos", "2026-12-01T10:00:00Z"));
});

afterAll(async () => {
  await testDb.close();
});

describe("listerPropositions", () => {
  it("trie la plus récente d'abord, puis par titre", async () => {
    const { fiches } = await service.listerPropositions(moi);
    expect(fiches.map((f) => f.id)).toEqual(["meme-jour", "recente", "vieille"]);
  });

  it("cherche sans accents ni casse, aussi dans le destinataire", async () => {
    expect((await service.listerPropositions(moi, { recherche: "developpe" })).fiches.map((f) => f.id)).toEqual(["recente"]);
    expect((await service.listerPropositions(moi, { recherche: "  CAMILLE " })).fiches.map((f) => f.id)).toEqual(["recente"]);
    expect((await service.listerPropositions(moi, { recherche: "zzz" })).fiches).toEqual([]);
  });

  it("ne rend rien d'un autre compte", async () => {
    expect((await service.listerPropositions(autre)).fiches).toEqual([]);
  });
});

describe("detailProposition", () => {
  it("rend la fiche calculée et le texte à copier, sans le destinataire", async () => {
    const { fiche: f, texte } = await service.detailProposition(moi, "recente");
    expect(f.blocs[0]?.ex[0]?.numero).toBe(1);
    expect(texte).toContain("Développé et tirage");
    expect(texte).toContain("Voir le geste : https://www.youtube.com/results?search_query=squat%20barre");
    expect(texte).not.toContain("Camille");
  });

  it("une fiche d'un autre compte ou inconnue est introuvable", async () => {
    await expect(service.detailProposition(autre, "recente")).rejects.toMatchObject({ code: "not_found" });
    await expect(service.detailProposition(moi, "nulle-part")).rejects.toMatchObject({ code: "not_found" });
  });
});

describe("ecrireProposition", () => {
  it("rejouée, met à jour sans doublon et garde la date de création", async () => {
    const premiere = await service.ecrireProposition(moi, fiche("rejeu", "Avant", "2026-11-01T10:00:00Z"));
    const seconde = await service.ecrireProposition(moi, { id: "rejeu", titre: "Après", contenu: { blocs: [bloc] } });
    expect([premiere.creee, seconde.creee]).toEqual([true, false]);
    const { fiches } = await service.listerPropositions(moi, { recherche: "apres" });
    expect(fiches).toHaveLength(1);
    expect(fiches[0]?.creeA).toBe("2026-11-01T10:00:00.000Z");
    expect((await service.listerPropositions(moi)).fiches).toHaveLength(4);
  });

  it("refuse une entrée invalide", async () => {
    const invalides = [
      { ...fiche("Mauvais Id", "T", "2026-12-01"), id: "Mauvais Id" },
      { id: "ok", titre: "   ", contenu: { blocs: [bloc] } },
      { id: "ok", titre: "T", contenu: { blocs: [] } },
      { id: "ok", titre: "T", contenu: { blocs: [{ ex: [{ series: "3 × 8" }] }] } },
      { id: "ok", titre: "T", contenu: { blocs: [bloc] }, creeA: "pas une date" },
    ];
    for (const entree of invalides) {
      await expect(service.ecrireProposition(moi, entree as never)).rejects.toMatchObject({ code: "validation_error" });
    }
    expect((await service.listerPropositions(moi)).fiches).toHaveLength(4);
  });
});
