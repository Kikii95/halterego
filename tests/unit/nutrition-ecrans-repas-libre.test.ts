import { describe, expect, it } from "vitest";
import { lireDecimal } from "@/components/shared/lire-decimal";
import { BROUILLON_VIDE, brouillonDepuisLigne, estLibre, lectureMacro, verifierRepasLibre } from "@/components/repas/repas-libre";
import { REPAS_LIBRE } from "@/core/constants";
import type { LigneJournal } from "@/lib/foods";

const LIGNE: LigneJournal = {
  id: "00000000-0000-4000-8000-000000000001",
  repas: "midi",
  source: "libre",
  ref: "libre",
  nom: "Plat du traiteur",
  quantiteG: 100,
  pour100: { kcal: 612.4, proteines: 34.6, glucides: 0, lipides: 0 },
};

describe("lireDecimal", () => {
  it("accepte la virgule, le point et les espaces des milliers", () => {
    expect(lireDecimal("1 250,5")).toBe(1250.5);
    expect(lireDecimal("600.25")).toBe(600.25);
  });
  it("rend null pour le vide et l'illisible", () => {
    expect(lireDecimal("")).toBeNull();
    expect(lireDecimal("   ")).toBeNull();
    expect(lireDecimal("six cents")).toBeNull();
  });
});

describe("verifierRepasLibre", () => {
  const base = { ...BROUILLON_VIDE("soir"), nom: "Pizza", kcal: "850", proteines: "32,5" };

  it("rend la saisie à envoyer, nom nettoyé", () => {
    const v = verifierRepasLibre({ ...base, nom: "  Pizza  " });
    expect(v).toEqual({ ok: true, saisie: { nom: "Pizza", kcal: 850, proteines: 32.5, glucides: null, lipides: null, repas: "soir" } });
  });
  it("envoie null pour des glucides et lipides laissés vides", () => {
    const v = verifierRepasLibre(base);
    expect(v.ok && [v.saisie.glucides, v.saisie.lipides]).toEqual([null, null]);
  });
  it("envoie les glucides et lipides saisis, virgule acceptée, zéro compris", () => {
    const v = verifierRepasLibre({ ...base, glucides: "90,5", lipides: "0" });
    expect(v.ok && [v.saisie.glucides, v.saisie.lipides]).toEqual([90.5, 0]);
  });
  it("refuse des glucides illisibles, négatifs ou hors borne", () => {
    expect(verifierRepasLibre({ ...base, glucides: "beaucoup" })).toMatchObject({ ok: false });
    expect(verifierRepasLibre({ ...base, lipides: "-1" })).toEqual({ ok: false, erreur: "Lipides négatifs" });
    expect(verifierRepasLibre({ ...base, glucides: String(REPAS_LIBRE.GLUCIDES_MAX_G + 1) })).toMatchObject({ ok: false });
  });
  it("relit une ligne : champ vide si inconnu, valeur décimale gardée sinon", () => {
    const b = brouillonDepuisLigne({ ...LIGNE, pour100: { ...LIGNE.pour100, glucides: 62.4 }, inconnus: { glucides: false, lipides: true } });
    expect([b.glucides, b.lipides]).toEqual(["62.4", ""]);
  });
  it("refuse un champ vide en le nommant", () => {
    expect(verifierRepasLibre({ ...base, kcal: "" })).toEqual({ ok: false, erreur: "Indique les kcal du repas" });
    expect(verifierRepasLibre({ ...base, proteines: " " })).toMatchObject({ ok: false });
  });
  it("accepte zéro protéine", () => {
    expect(verifierRepasLibre({ ...base, proteines: "0" }).ok).toBe(true);
  });
  it("refuse un nom vide", () => {
    expect(verifierRepasLibre({ ...base, nom: "   " })).toEqual({ ok: false, erreur: "Donne un nom au repas" });
  });
  it("refuse au-delà des bornes d'un repas, avec le message du serveur", () => {
    const v = verifierRepasLibre({ ...base, kcal: String(REPAS_LIBRE.KCAL_MAX + 1) });
    expect(v).toEqual({ ok: false, erreur: `Au plus ${REPAS_LIBRE.KCAL_MAX} kcal pour un repas` });
  });
  it("refuse un négatif", () => {
    expect(verifierRepasLibre({ ...base, kcal: "-5" })).toEqual({ ok: false, erreur: "Énergie négative" });
  });
});

describe("ligne libre à l'écran", () => {
  it("reconnaît une ligne libre par sa source", () => {
    expect(estLibre(LIGNE)).toBe(true);
    expect(estLibre({ ...LIGNE, source: "ciqual" })).toBe(false);
  });
  it("reprend les valeurs de la ligne pour la corriger, kcal et protéines arrondies", () => {
    expect(brouillonDepuisLigne(LIGNE)).toEqual({ nom: "Plat du traiteur", kcal: "612", proteines: "35", glucides: "0", lipides: "0", repas: "midi" });
  });
  it("marque un minimum seulement quand le total est partiel", () => {
    expect(lectureMacro(80, true)).toBe("≥ 80");
    expect(lectureMacro(80, false)).toBe("80");
  });
});
