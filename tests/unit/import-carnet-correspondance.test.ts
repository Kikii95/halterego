import { describe, expect, it } from "vitest";
import { CATALOGUE_DU_CODE } from "@/lib/training/catalogue";
import { CORRESPONDANCE, resoudre } from "@/lib/import/carnet/correspondance";
import { ANCIENS_EXERCICES, PROGRAMMES_EMBARQUES } from "@/lib/import/carnet/embarques";
import type { ExCarnet } from "@/lib/import/carnet/types";
import { uuidDepuis, uuidV5 } from "@/lib/import/carnet/uuid";

function idsDuCarnet(): string[] {
  const exercices = PROGRAMMES_EMBARQUES.flatMap((p) =>
    p.ex.filter((el): el is ExCarnet => "id" in el),
  );
  const ids = [
    ...exercices.map((e) => e.id),
    ...exercices.flatMap((e) => (e.alt ? [e.alt.id] : [])),
    ...ANCIENS_EXERCICES.map((e) => e.id),
  ];
  return [...new Set(ids)];
}

describe("table de correspondance", () => {
  it("les trois cas tranchés le 10/12", () => {
    expect(resoudre("rowa")).toMatchObject({ exerciceId: "tirage-horizontal", fusionne: true });
    expect(resoudre("poul")).toMatchObject({ exerciceId: "extension-poulie", fusionne: true });
    expect(resoudre("lcurl")).toMatchObject({ exerciceId: "carnet-lcurl", fusionne: false });
  });

  it("un exercice inconnu de la table devient carnet-<id> sans erreur", () => {
    expect(resoudre("zzz")).toEqual({ exerciceId: "carnet-zzz", fusionne: false, ligne: null });
  });

  it("aucune ressemblance de nom : « Leg extension » fusionne par sa ligne, « Leg curl » jamais", () => {
    expect(resoudre("lext").exerciceId).toBe("leg-extension");
    expect(resoudre("lcurl").exerciceId).not.toMatch(/^leg-curl/);
  });

  it("couvre chaque exercice du carnet (programmes, variantes, anciens), une seule ligne chacun", () => {
    const connus = CORRESPONDANCE.map((l) => l.carnetId);
    expect(new Set(connus).size).toBe(connus.length);
    expect([...idsDuCarnet()].sort()).toEqual([...connus].sort());
  });

  it("chaque fusion vise une entrée existante du catalogue, jamais deux fois la même", () => {
    const cibles = CORRESPONDANCE.filter((l) => l.verdict === "fusion").map(
      (l) => l.catalogueId ?? "",
    );
    for (const id of cibles) expect(CATALOGUE_DU_CODE.has(id)).toBe(true);
    expect(new Set(cibles).size).toBe(cibles.length);
  });

  it("chaque ligne porte sa raison, et un exercice à part n'a pas d'entrée du catalogue", () => {
    for (const l of CORRESPONDANCE) {
      expect(l.raison.length).toBeGreaterThan(0);
      if (l.verdict === "a-part") expect(l.catalogueId).toBeNull();
    }
  });

  it("l'identifiant gardé à part ne croise jamais un identifiant du catalogue", () => {
    for (const l of CORRESPONDANCE.filter((x) => x.verdict === "a-part")) {
      expect(CATALOGUE_DU_CODE.has(resoudre(l.carnetId).exerciceId)).toBe(false);
    }
  });

  it("totaux : 25 fusionnés, 13 gardés à part", () => {
    expect(CORRESPONDANCE.filter((l) => l.verdict === "fusion")).toHaveLength(25);
    expect(CORRESPONDANCE.filter((l) => l.verdict === "a-part")).toHaveLength(13);
  });
});

describe("uuidDepuis", () => {
  it("UUID v5 : vecteur de la RFC 4122 (espace DNS, « www.example.com »)", () => {
    expect(uuidV5("6ba7b810-9dad-11d1-80b4-00c04fd430c8", "www.example.com")).toBe(
      "2ed6657d-e927-568b-95e1-2665a8aea6a2",
    );
  });

  it("déterministe, bien formé, sensible à la clé", () => {
    const a = uuidDepuis("carnet:meals:m1");
    expect(a).toBe(uuidDepuis("carnet:meals:m1"));
    expect(a).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-5[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
    expect(a).not.toBe(uuidDepuis("carnet:meals:m2"));
  });
});
