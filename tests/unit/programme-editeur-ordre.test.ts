import { describe, expect, it } from "vitest";
import { PROGRAMME_PERSO } from "@/core/constants";
import { deplacer, estPersonnel, identifiantJournee, identifiantLibre, identifiantPerso, inserer, programmesCitant, racine, retirer } from "@/components/programme/editeur-ordre";
import { identifiantPersoSchema } from "@/lib/validation/programme";

describe("éditeur de programme : ordre des listes", () => {
  it("monte et descend d'un rang, sans toucher la liste d'origine", () => {
    const liste = ["a", "b", "c"];
    expect(deplacer(liste, 1, -1)).toEqual(["b", "a", "c"]);
    expect(deplacer(liste, 1, 1)).toEqual(["a", "c", "b"]);
    expect(liste).toEqual(["a", "b", "c"]);
  });

  it("au bord de la liste, rien ne bouge", () => {
    expect(deplacer(["a", "b"], 0, -1)).toEqual(["a", "b"]);
    expect(deplacer(["a", "b"], 1, 1)).toEqual(["a", "b"]);
    expect(deplacer(["a", "b"], 5, -1)).toEqual(["a", "b"]);
  });

  it("retirer puis inserer à son rang remet la liste d'origine", () => {
    const liste = ["a", "b", "c", "d"];
    expect(inserer(retirer(liste, 2), 2, "c")).toEqual(liste);
    expect(inserer(["a"], 9, "z")).toEqual(["a", "z"]);
    expect(inserer(["a"], -3, "z")).toEqual(["z", "a"]);
  });
});

describe("éditeur de programme : identifiants perso-<slug>", () => {
  it("passe un nom en slug : sans accent, minuscules, tirets", () => {
    expect(racine("Haut du corps & Épaules")).toBe("haut-du-corps-epaules");
    expect(racine("  Séance A  ")).toBe("seance-a");
    expect(racine("Œuf à 100 %")).toBe("uf-a-100");
  });

  it("un nom sans caractère utilisable donne une racine de repli", () => {
    expect(racine("!!!")).toBe("sans-nom");
    expect(racine("")).toBe("sans-nom");
  });

  it("préfixe `perso-` et reste valide pour le schéma du serveur", () => {
    for (const nom of ["Push Pull Legs", "Jambes (lourdes)", "été 2027", "!!!"]) {
      const id = identifiantPerso(nom, new Set());
      expect(id.startsWith(PROGRAMME_PERSO.PREFIXE_PERSO)).toBe(true);
      expect(identifiantPersoSchema.safeParse(id).success).toBe(true);
    }
  });

  it("ajoute -2, -3… quand l'identifiant est pris", () => {
    const pris = new Set(["perso-push", "perso-push-2"]);
    expect(identifiantPerso("Push", pris)).toBe("perso-push-3");
    expect(identifiantPerso("Pull", pris)).toBe("perso-pull");
  });

  it("ne dépasse jamais la longueur permise, même avec un suffixe", () => {
    const long = "x".repeat(200);
    const premier = identifiantPerso(long, new Set());
    expect(premier.length).toBeLessThanOrEqual(PROGRAMME_PERSO.ID_MAX);
    const second = identifiantPerso(long, new Set([premier]));
    expect(second).not.toBe(premier);
    expect(second.length).toBeLessThanOrEqual(PROGRAMME_PERSO.ID_MAX);
    expect(identifiantPersoSchema.safeParse(second).success).toBe(true);
  });

  it("l'identifiant d'une journée est le nom en slug, unique dans le programme", () => {
    expect(identifiantJournee("Dos & biceps", new Set())).toBe("dos-biceps");
    expect(identifiantJournee("Dos & biceps", new Set(["dos-biceps"]))).toBe("dos-biceps-2");
    expect(identifiantLibre("a", new Set(["a"]), 3)).toBe("a-2");
  });

  it("distingue un identifiant personnel d'un identifiant du code", () => {
    expect(estPersonnel("perso-push")).toBe(true);
    expect(estPersonnel("carnet-programme")).toBe(true);
    expect(estPersonnel("full-body-3")).toBe(false);
  });
});

describe("éditeur de programme : exercices cités", () => {
  const programmes = [
    { id: "p1", nom: "Un", jours: [{ creneaux: [{ exerciceId: "perso-curl" }] }] },
    { id: "p2", nom: "Deux", jours: [{ creneaux: [{ exerciceId: "squat", variante: { exerciceId: "perso-curl" } }] }] },
    { id: "p3", nom: "Trois", jours: [{ creneaux: [{ exerciceId: "squat" }] }] },
  ];

  it("trouve les programmes qui citent l'exercice, variante comprise", () => {
    expect(programmesCitant(programmes, "perso-curl").map((p) => p.id)).toEqual(["p1", "p2"]);
    expect(programmesCitant(programmes, "perso-inconnu")).toEqual([]);
  });
});
