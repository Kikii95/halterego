import { describe, expect, it } from "vitest";
import { PROPOSITIONS } from "@/core/constants";
import { comptes, filtrerFiches, lienGeste, lireFiche, lireFiches, liensGestes } from "@/lib/propositions/fiche";
import { texteFiche } from "@/lib/propositions/texte";

const complete = {
  id: "haut-du-corps",
  titre: "Haut du corps : séance courte",
  pour: "Ami fictif, débutant",
  duree: "1 h environ",
  chapeau: "Deux blocs dans l'ordre de la salle.",
  regles: ["Repos complet entre les blocs"],
  blocs: [
    { nom: "Échauffement", ex: [{ n: "Rameur, allure tranquille", series: "5 min", q: "rameur technique débutant" }] },
    {
      nom: "Le dos",
      ex: [
        {
          n: "Tirage vertical, prise large",
          series: "4 × 8 à 12",
          repos: "90 s",
          travaille: "Le grand dorsal.",
          geste: "Tire la barre vers le haut de la poitrine.",
          q: "tirage vertical exécution",
        },
        { n: "Rowing haltère", series: "3 × 10 par bras" },
      ],
    },
  ],
  questions: [{ q: "Et si j'ai mal ?", r: "Tu arrêtes." }],
  eviter: ["Balancer le buste"],
  note: "À refaire chaque semaine.",
  creeA: "2026-12-01T10:00:00.000Z",
};

const TEXTE_ATTENDU = [
  "Haut du corps : séance courte\nDurée : 1 h environ",
  "Deux blocs dans l'ordre de la salle.",
  [
    "LA FOURCHETTE CHOISIT TA CHARGE",
    "Chaque exercice donne une fourchette de répétitions, par exemple 8 à 12. Choisis un poids qui te fait finir la série dans cette fourchette, en t'arrêtant quand il te reste 1 à 3 répétitions possibles. Tu n'as pas besoin d'aller jusqu'à l'échec : t'en approcher suffit, et c'est ce qui compte le plus.",
    "Trouver ton poids :",
    "• Tu n'atteins pas le bas de la fourchette → trop lourd, baisse.",
    "• Tu atteins le bas, et il te reste 1 à 3 répétitions en réserve → c'est ton poids.",
    "• Tu atteins le haut et tu pourrais encore en faire plus de 3 → trop léger, monte.",
    "Progresser : quand toutes tes séries arrivent en haut de la fourchette, monte la charge la fois suivante.",
  ].join("\n"),
  "RÈGLES DE CETTE SÉANCE\n• Repos complet entre les blocs",
  `ÉCHAUFFEMENT\n\nRameur, allure tranquille · 5 min\nVoir le geste : ${PROPOSITIONS.RECHERCHE_VIDEO}rameur%20technique%20d%C3%A9butant`,
  [
    "LE DOS",
    `1. Tirage vertical, prise large · 4 × 8 à 12 · repos 90 s\nTravaille : le grand dorsal.\nGeste : tire la barre vers le haut de la poitrine.\nVoir le geste : ${PROPOSITIONS.RECHERCHE_VIDEO}tirage%20vertical%20ex%C3%A9cution`,
    "2. Rowing haltère · 3 × 10 par bras",
  ].join("\n\n"),
  "QUESTIONS\n\nEt si j'ai mal ?\nTu arrêtes.",
  "À ÉVITER\n• Balancer le buste",
  "Note : À refaire chaque semaine.",
].join("\n\n");

describe("lecture d'une fiche", () => {
  it("fiche complète : texte à copier identique à celui du carnet, sans « pour qui »", () => {
    const fiche = lireFiche(complete);
    expect(fiche).not.toBeNull();
    const texte = texteFiche(fiche!);
    expect(texte).toBe(`${TEXTE_ATTENDU}\n`);
    expect(texte).not.toContain("Ami fictif");
  });

  it("numérote hors échauffement, compte exercices, séries et liens", () => {
    const fiche = lireFiche(complete)!;
    expect(fiche.blocs[0]?.ex[0]?.numero).toBeUndefined();
    expect(fiche.blocs[1]?.ex.map((x) => x.numero)).toEqual([1, 2]);
    expect(comptes(fiche)).toEqual({ exercices: 2, series: 7 });
    expect(liensGestes(fiche)).toHaveLength(2);
  });

  it("champs manquants : la fiche reste lisible", () => {
    const fiche = lireFiche({ titre: " T ", blocs: [{ ex: [{ n: "Planche" }, { series: "3 × 10" }, null] }], note: "", questions: [{}], regles: "x" });
    expect(fiche?.titre).toBe("T");
    expect(fiche?.blocs[0]?.ex).toEqual([{ n: "Planche", numero: 1 }]);
    expect(fiche?.ecartes).toBe(2);
    expect(fiche?.questions).toEqual([]);
    expect(fiche?.regles).toEqual([]);
    expect(fiche && "note" in fiche).toBe(false);
    expect(fiche?.creeA).toBe("");
  });

  it.each([null, undefined, 42, "texte", [], {}, { titre: "T" }, { blocs: [] }, { titre: "T", blocs: "x" }])("entrée qui n'est pas une fiche (%j) : écartée sans exception", (entree) => {
    expect(lireFiche(entree)).toBeNull();
  });

  it("une date illisible ne fait pas lever", () => {
    expect(lireFiche({ titre: "T", blocs: [], creeA: new Date("nope") })?.creeA).toBe("");
    expect(lireFiche({ titre: "T", blocs: [], creeA: Date.parse("2026-12-01T10:00:00Z") })?.creeA).toBe("2026-12-01T10:00:00.000Z");
  });
});

describe("liste, tri et recherche", () => {
  const docs = [
    { id: "a", titre: "Ancienne", blocs: [], creeA: "2026-01-01" },
    { id: "b", titre: "Épaules", pour: "Amie débutante", blocs: [], creeA: "2026-12-01T10:00:00.000Z" },
    { id: "c", titre: "Sans date", blocs: [] },
    { id: "x", blocs: [] },
    "pas une fiche",
  ];

  it("la plus récente d'abord, illisibles comptées", () => {
    const { fiches, ecartees } = lireFiches(docs);
    expect(fiches.map((f) => f.id)).toEqual(["b", "a", "c"]);
    expect(ecartees).toBe(2);
    expect(lireFiches("nimporte quoi")).toEqual({ fiches: [], ecartees: 0 });
  });

  it("recherche sans accents ni casse sur le titre et « pour qui »", () => {
    const { fiches } = lireFiches(docs);
    expect(filtrerFiches(fiches, "epaule").map((f) => f.titre)).toEqual(["Épaules"]);
    expect(filtrerFiches(fiches, "DEBUT").map((f) => f.id)).toEqual(["b"]);
    expect(filtrerFiches(fiches, "  ")).toHaveLength(3);
    expect(filtrerFiches(fiches, "zzz")).toEqual([]);
  });
});

describe("lien de recherche vidéo", () => {
  it("construit depuis la constante, encodé ; rien sans texte", () => {
    expect(lienGeste("face pull exécution")).toBe(`${PROPOSITIONS.RECHERCHE_VIDEO}face%20pull%20ex%C3%A9cution`);
    expect(lienGeste("  ")).toBeNull();
    expect(lienGeste(12)).toBeNull();
  });
});
