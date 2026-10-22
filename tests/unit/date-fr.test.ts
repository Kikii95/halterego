import { describe, expect, it } from "vitest";
import { masque, versFr, versIso } from "@/components/profil/date-fr";

describe("date de naissance au format français", () => {
  it("affiche une date ISO en JJ/MM/AAAA", () => {
    expect(versFr("2005-03-14")).toBe("14/03/2005");
    expect(versFr("")).toBe("");
  });

  it("pose les barres pendant la frappe et ignore le reste", () => {
    expect(masque("14")).toBe("14");
    expect(masque("1403")).toBe("14/03");
    expect(masque("14032005")).toBe("14/03/2005");
    expect(masque("14/03/20059")).toBe("14/03/2005");
  });

  it("rend l'ISO d'une date complète et valide, rien sinon", () => {
    expect(versIso("14/03/2005")).toBe("2005-03-14");
    expect(versIso("14/03/20")).toBe("");
    expect(versIso("31/02/2005")).toBe("");
  });
});
