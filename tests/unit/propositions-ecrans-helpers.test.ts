import { describe, expect, it } from "vitest";
import { PROPOSITIONS_ECRAN } from "@/core/constants";
import {
  affichesDepuisUrl,
  chiffresFiche,
  idDepuisAdresse,
  lectureListe,
  lienFiche,
  lienListe,
  noteEcartees,
  noteEntreesEcartees,
  pluriel,
  rechercheDepuisUrl,
  sousTitre,
  tranche,
} from "@/lib/propositions/ecran";
import { filtrerFiches, lireFiche } from "@/lib/propositions/fiche";

const { PAGE, AFFICHEES_MAX, RECHERCHE_MAX, ROUTE_LISTE } = PROPOSITIONS_ECRAN;

const fiche = lireFiche({
  id: "dos-debutante",
  titre: "Séance dos, débutante",
  pour: "Amie fictive",
  duree: "50 min",
  blocs: [
    { nom: "Échauffement", ex: [{ n: "Rameur", series: "5 min" }] },
    { nom: "Dos", ex: [{ n: "Tirage", series: "4 × 10" }, { n: "Rowing", series: "3 × 12" }] },
  ],
})!;

describe("paramètres d'URL", () => {
  it("la recherche : première valeur, bords retirés, longueur bornée", () => {
    expect(rechercheDepuisUrl("  dos  ")).toBe("dos");
    expect(rechercheDepuisUrl(["jambes", "dos"])).toBe("jambes");
    expect(rechercheDepuisUrl(undefined)).toBe("");
    expect(rechercheDepuisUrl("x".repeat(RECHERCHE_MAX + 50))).toHaveLength(RECHERCHE_MAX);
  });

  it("le nombre affiché : entier positif borné, sinon une page", () => {
    expect(affichesDepuisUrl("40")).toBe(40);
    expect(affichesDepuisUrl(["60", "20"])).toBe(60);
    expect(affichesDepuisUrl(undefined)).toBe(PAGE);
    expect(affichesDepuisUrl("abc")).toBe(PAGE);
    expect(affichesDepuisUrl("0")).toBe(PAGE);
    expect(affichesDepuisUrl("-5")).toBe(PAGE);
    expect(affichesDepuisUrl("999999999")).toBe(AFFICHEES_MAX);
  });

  it("l'identifiant d'une adresse : décodé, null s'il est vide ou mal encodé", () => {
    expect(idDepuisAdresse("haut-du-corps")).toBe("haut-du-corps");
    expect(idDepuisAdresse("dos%20d%C3%A9butante")).toBe("dos débutante");
    expect(idDepuisAdresse("%20")).toBeNull();
    expect(idDepuisAdresse("%E0%A4%A")).toBeNull();
  });
});

describe("liens", () => {
  it("la liste garde la recherche et ne répète pas la première page", () => {
    expect(lienListe("")).toBe(ROUTE_LISTE);
    expect(lienListe("dos", PAGE)).toBe(`${ROUTE_LISTE}?q=dos`);
    expect(lienListe("jambes lourdes", PAGE * 2)).toBe(`${ROUTE_LISTE}?q=jambes+lourdes&n=${PAGE * 2}`);
    expect(lienListe("", PAGE * 3)).toBe(`${ROUTE_LISTE}?n=${PAGE * 3}`);
  });

  it("la fiche encode son identifiant", () => {
    expect(lienFiche("dos-debutante")).toBe(`${ROUTE_LISTE}/dos-debutante`);
    expect(lienFiche("a/b c")).toBe(`${ROUTE_LISTE}/a%2Fb%20c`);
  });
});

describe("pagination", () => {
  it("découpe et compte le reste", () => {
    const liste = Array.from({ length: 45 }, (_, i) => i);
    expect(tranche(liste, PAGE)).toEqual({ visibles: liste.slice(0, PAGE), restantes: 45 - PAGE });
    expect(tranche(liste, 60)).toEqual({ visibles: liste, restantes: 0 });
    expect(tranche([], PAGE)).toEqual({ visibles: [], restantes: 0 });
  });
});

describe("textes de lecture", () => {
  it("pluriel : 0 et 1 au singulier, nombres à la française", () => {
    expect(pluriel(0, "séance", "séances")).toBe("0 séance");
    expect(pluriel(1, "séance", "séances")).toBe("1 séance");
    expect(pluriel(2, "séance", "séances")).toBe("2 séances");
    expect(pluriel(1250, "séance", "séances")).toMatch(/^1\s250 séances$/u);
  });

  it("sous-titre et chiffres d'une fiche (échauffement non compté)", () => {
    expect(sousTitre(fiche)).toBe("Amie fictive · 50 min");
    expect(chiffresFiche(fiche)).toBe("2 exercices · 7 séries");
    const sansRien = lireFiche({ id: "x", titre: "Vide", blocs: [] })!;
    expect(sousTitre(sansRien)).toBe("");
    expect(chiffresFiche(sansRien)).toBe("");
  });

  it("lecture de la liste, avec ou sans recherche", () => {
    expect(lectureListe(12, 12, "")).toBe("12 séances, la plus récente d'abord");
    expect(lectureListe(1, 1, "")).toBe("1 séance, la plus récente d'abord");
    expect(lectureListe(12, 3, "dos")).toBe("3 séances trouvées sur 12");
    expect(lectureListe(12, 0, "dos")).toBe("0 séance trouvée sur 12");
  });

  it("mentionne les fiches et les entrées écartées, rien s'il n'y en a pas", () => {
    expect(noteEcartees(0)).toBeNull();
    expect(noteEcartees(1)).toBe("1 fiche illisible écartée de cette liste.");
    expect(noteEcartees(3)).toBe("3 fiches illisibles écartées de cette liste.");
    expect(noteEntreesEcartees(0)).toBeNull();
    expect(noteEntreesEcartees(1)).toBe("1 entrée illisible n'est pas affichée dans cette fiche.");
    expect(noteEntreesEcartees(2)).toBe("2 entrées illisibles ne sont pas affichées dans cette fiche.");
  });
});

describe("recherche des écrans, sans accents ni casse", () => {
  it("trouve par titre et par « pour qui » (volume : 500 fiches)", () => {
    const fiches = Array.from({ length: 500 }, (_, i) =>
      lireFiche({ id: `f${i}`, titre: i % 50 === 0 ? `Épaules ${i}` : `Séance ${i}`, pour: i % 7 === 0 ? "Débutante" : "", blocs: [] })!,
    );
    expect(filtrerFiches(fiches, "epaules")).toHaveLength(10);
    expect(filtrerFiches(fiches, "DEBUTANTE").length).toBe(Math.ceil(500 / 7));
    expect(filtrerFiches(fiches, "")).toHaveLength(500);
    expect(filtrerFiches(fiches, "zzz")).toHaveLength(0);
  });
});
