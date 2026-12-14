import { describe, expect, it } from "vitest";
import { z } from "zod";
import { uuidParCle } from "@/lib/server/services/connecteur-cle";
import { noteSeanceEntreeSchema, repasEntreeSchema } from "@/lib/validation/connecteur";

const COMPTE = "11111111-1111-4111-8111-111111111111";
const FORME_V8 = /^[0-9a-f]{8}-[0-9a-f]{4}-8[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

describe("uuidParCle (ADR-0004 § 4)", () => {
  it("rend un uuid v8 RFC 9562 que z.uuid() accepte", () => {
    for (const cle of ["a", "2026-12-10-midi-1", "z".repeat(64)]) {
      const id = uuidParCle(COMPTE, "ajouter_repas", cle);
      expect(id).toMatch(FORME_V8);
      expect(z.uuid().safeParse(id).success).toBe(true);
    }
  });

  it("est déterministe, et change avec le compte, l'outil ou la clé", () => {
    const base = uuidParCle(COMPTE, "ajouter_repas", "midi-1");
    expect(uuidParCle(COMPTE, "ajouter_repas", "midi-1")).toBe(base);
    expect(uuidParCle("22222222-2222-4222-8222-222222222222", "ajouter_repas", "midi-1")).not.toBe(base);
    expect(uuidParCle(COMPTE, "ajouter_repas_libre", "midi-1")).not.toBe(base);
    expect(uuidParCle(COMPTE, "ajouter_repas", "midi-2")).not.toBe(base);
  });
});

describe("clé des entrées d'écriture", () => {
  const repas = { jour: "2026-12-10", repas: "midi", source: "ciqual", ref: "x", quantiteG: 100 };

  it("accepte 1 et 64 caractères [a-z0-9-], refuse 0, 65, majuscules, espace et caractère accentué", () => {
    const essai = (cle: string) => repasEntreeSchema.safeParse({ ...repas, cle }).success;
    expect(essai("a")).toBe(true);
    expect(essai("a".repeat(64))).toBe(true);
    for (const mauvaise of ["", "a".repeat(65), "Midi", "midi 1", "dîner", "midi_1"]) expect(essai(mauvaise), mauvaise).toBe(false);
  });

  it("note de séance : une clé ou un id, jamais les deux ni aucun", () => {
    const id = uuidParCle(COMPTE, "seance", "s");
    const essai = (corps: object) => noteSeanceEntreeSchema.safeParse({ texte: "bien", ...corps }).success;
    expect(essai({ cle_seance: "s" })).toBe(true);
    expect(essai({ id })).toBe(true);
    expect(essai({ cle_seance: "s", id })).toBe(false);
    expect(essai({})).toBe(false);
  });
});
