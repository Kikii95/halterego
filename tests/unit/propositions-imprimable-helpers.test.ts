import { describe, expect, it } from "vitest";
import { lireFiche } from "@/lib/propositions/fiche";
import { lienImprimer, mesuresExercice, metaFeuille, numeroExercice, titreDocument } from "@/lib/propositions/imprimable";

const fiche = (extra: Record<string, unknown> = {}) => {
  const f = lireFiche({ titre: "Haut du corps : été, 3 séries !", blocs: [], ...extra });
  if (!f) throw new Error("fiche illisible");
  return f;
};

describe("titreDocument", () => {
  it("donne un nom de fichier sans accent ni ponctuation", () => {
    expect(titreDocument(fiche())).toBe("haut-du-corps-ete-3-series");
  });
  it("retombe sur un nom par défaut sans lettre exploitable", () => {
    expect(titreDocument(fiche({ titre: "???" }))).toBe("seance");
  });
});

describe("metaFeuille", () => {
  it("n'écrit que la durée, jamais le « pour qui »", () => {
    expect(metaFeuille(fiche({ pour: "Débutant", duree: "55 min" }))).toBe("55 min");
  });
  it("est vide sans durée", () => {
    expect(metaFeuille(fiche({ pour: "Débutant" }))).toBe("");
  });
});

describe("mesuresExercice et numeroExercice", () => {
  it("joint séries et repos", () => {
    expect(mesuresExercice({ n: "A", series: "3 × 10", repos: "90 s" })).toBe("3 × 10 · repos 90 s");
    expect(mesuresExercice({ n: "A" })).toBe("");
  });
  it("numérote sur deux chiffres, sans numéro pour l'échauffement", () => {
    expect(numeroExercice({ n: "A", numero: 3 })).toBe("03");
    expect(numeroExercice({ n: "A" })).toBeNull();
  });
});

describe("lienImprimer", () => {
  it("encode l'identifiant et pointe la sous-page", () => {
    expect(lienImprimer("a b")).toBe("/reperes/seances/a%20b/imprimer");
  });
});
