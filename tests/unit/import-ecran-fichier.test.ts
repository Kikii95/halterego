import { describe, expect, it } from "vitest";
import { IMPORT_CARNET, IMPORT_ECRAN } from "@/core/constants";
import {
  ERREUR_RESEAU,
  erreurDepuisStatut,
  lireTexteExport,
  pluriel,
  prerequisManquants,
  refusTaille,
  tailleLisible,
} from "@/lib/import/ecran";
import { jeuNormal } from "./import-carnet-fabrique";

const espaces = (t: string | null): string => (t ?? "").replace(/\s/g, " ");
const { STATUT, ROUTE_CONSENTEMENT, ROUTE_PROFIL, ROUTE_CONNEXION } = IMPORT_ECRAN;

describe("lecture du fichier déposé", () => {
  it("accepte l'export fictif du banc normal", () => {
    const lu = lireTexteExport(JSON.stringify(jeuNormal()));
    expect(lu.ok).toBe(true);
  });

  it("accepte un export qui ne porte qu'une rubrique", () => {
    expect(lireTexteExport('{"weights":[]}').ok).toBe(true);
  });

  it("refuse un texte qui n'est pas du JSON", () => {
    const lu = lireTexteExport("pas du json");
    expect(lu).toEqual({ ok: false, error: expect.stringContaining("pas du JSON") });
  });

  it.each(["[]", "42", "null", '"texte"', "{}", '{"autre":1}'])("refuse %s : pas un export du carnet", (texte) => {
    const lu = lireTexteExport(texte);
    expect(lu).toEqual({ ok: false, error: expect.stringContaining("ne ressemble pas à un export") });
  });
});

describe("taille", () => {
  it("laisse passer un fichier sous la limite, refuse au-delà avec la taille lue", () => {
    expect(refusTaille(IMPORT_CARNET.TAILLE_MAX_OCTETS)).toBeNull();
    const refus = espaces(refusTaille(IMPORT_CARNET.TAILLE_MAX_OCTETS + 1));
    expect(refus).toContain("4 Mio");
    expect(refus).toContain("4 096 Ko");
  });

  it("écrit la taille en Ko, au moins 1", () => {
    expect(espaces(tailleLisible(740 * 1024))).toBe("740 Ko");
    expect(tailleLisible(10)).toBe("1 Ko");
  });

  it("accorde le pluriel à partir de 2", () => {
    expect(pluriel(1, "ligne", "lignes")).toBe("1 ligne");
    expect(pluriel(0, "ligne", "lignes")).toBe("0 ligne");
    expect(espaces(pluriel(1825, "ligne", "lignes"))).toBe("1 825 lignes");
  });
});

describe("erreurs de la route", () => {
  it("401, 403 et 409 portent chacun leur action", () => {
    expect(erreurDepuisStatut(STATUT.NON_CONNECTE, "x").action?.href).toBe(ROUTE_CONNEXION);
    expect(erreurDepuisStatut(STATUT.SANS_CONSENTEMENT, "x").action?.href).toBe(ROUTE_CONSENTEMENT);
    expect(erreurDepuisStatut(STATUT.SANS_PROFIL, "x").action?.href).toBe(ROUTE_PROFIL);
  });

  it("un refus de contenu garde le message du serveur, sans action", () => {
    expect(erreurDepuisStatut(400, "Export trop volumineux")).toEqual({ message: "Export trop volumineux", action: null });
  });

  it("la coupure réseau dit que rien n'a été écrit", () => {
    expect(ERREUR_RESEAU.message).toContain("Rien n'a été envoyé ni écrit");
  });

  it("liste les prérequis manquants, dans l'ordre consentement puis profil", () => {
    expect(prerequisManquants({ profil: true, consentement: true })).toEqual([]);
    expect(prerequisManquants({ profil: false, consentement: true }).map((a) => a.href)).toEqual([ROUTE_PROFIL]);
    expect(prerequisManquants({ profil: false, consentement: false }).map((a) => a.href)).toEqual([ROUTE_CONSENTEMENT, ROUTE_PROFIL]);
  });
});
