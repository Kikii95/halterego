import { describe, expect, it } from "vitest";
import { IMPORT_CARNET } from "@/core/constants";
import { isAppError } from "@/core/errors";
import { lireExport, lireExportTexte } from "@/lib/import/carnet/lecture";
import { jeuNormal } from "./import-carnet-fabrique";

function erreurDe(fn: () => unknown) {
  try {
    fn();
  } catch (e) {
    return e;
  }
  return null;
}

describe("lireExport : jeu normal", () => {
  const lu = lireExport(jeuNormal());

  it("lit toutes les collections sans rien écarter", () => {
    expect(lu.logs).toHaveLength(7);
    expect(lu.meals).toHaveLength(80);
    expect(lu.stock).toHaveLength(12);
    expect(lu.weights).toHaveLength(21);
    expect(lu.fiches).toHaveLength(5);
    expect(Object.values(lu.ecarts.collections).every((n) => n === 0)).toBe(true);
  });

  it("le dimanche du carnet reste 0 à la lecture, le planning garde ses trois jours", () => {
    expect(lu.plan).toEqual({ 1: "jambes", 4: "bras", 6: "dospecs" });
  });

  it("une case cochée du carnet ({done:true}) est lue comme une série à 0 × 0", () => {
    const echauffement = lu.logs[0]?.sets.find((s) => s.exerciceId === "warm");
    expect(echauffement?.series).toEqual([{ index: 0, kg: 0, reps: 0 }]);
  });
});

describe("lireExport : tolérance", () => {
  it("export vide, collections absentes : rien ne lève, tout est vide", () => {
    const lu = lireExport({});
    expect(lu.logs).toEqual([]);
    expect(lu.meals).toEqual([]);
    expect(lu.settings).toEqual({ kcal: null, prot: null, bonus: null, arm: null, sessions: null });
  });

  it("champs mal typés : lus ou écartés et comptés par collection", () => {
    const lu = lireExport({
      logs: {
        "2026-12-01_bras": {
          date: "2026-12-01",
          session: "bras",
          sets: {
            dev: [
              { kg: "12,5", reps: "8", done: true },
              { kg: 10, reps: "x", done: true },
              { kg: 10, reps: 8 },
            ],
          },
        },
        mauvais: { date: 12, session: "bras" },
        nul: null,
      },
      plan: { days: { 1: "bras", 9: "bras", 2: 5 } },
      meals: [
        { id: "a", date: "2026-12-01", name: "Riz", kcal: "620", prot: 20 },
        { id: "b", date: "pas-un-jour", kcal: 1 },
        "texte",
        { id: "a", date: "2026-12-01", kcal: 5 },
      ],
      stock: [{ id: "s", name: "Lait", qty: 2 }, { name: "sans id" }, 42],
      weights: [
        { date: "2026-12-01", kg: 64 },
        { date: "2026-12-01", kg: 63.5 },
        { date: "2026-12-02", kg: "lourd" },
      ],
      settings: "texte",
      programmes: [
        {
          id: "p",
          name: "P",
          ordre: "x",
          ex: [{ id: "a", n: "A", s: 3, lo: 8, hi: 12 }, { z: "Zone" }, 5, { id: "b" }],
        },
        { id: "vide", name: "V", ex: [] },
      ],
      seances_externes: [
        { id: "f", titre: "Fiche", blocs: [{ ex: [{ n: "Planche" }, { x: 1 }] }] },
        { id: "g", titre: "Sans blocs" },
      ],
    });
    expect(lu.logs).toHaveLength(1);
    expect(lu.logs[0]?.sets[0]?.series).toEqual([{ index: 0, kg: 12.5, reps: 8 }]);
    expect(lu.ecarts.seriesIllisibles).toBe(1);
    expect(lu.ecarts.seriesNonValidees).toBe(1);
    expect(lu.ecarts.collections).toMatchObject({
      logs: 2,
      plan: 2,
      meals: 3,
      stock: 2,
      weights: 2,
      programmes: 1,
      seances_externes: 1,
    });
    expect(lu.plan).toEqual({ 1: "bras" });
    expect(lu.programmes).toHaveLength(1);
    expect(lu.programmes[0]?.ex).toHaveLength(2);
    expect(lu.ecarts.creneauxIllisibles).toBe(2);
    expect(lu.weights).toEqual([{ date: "2026-12-01", kg: 63.5 }]);
    expect(lu.ecarts.blocsDeFicheEcartes).toBe(1);
    expect(lu.settings.kcal).toBeNull();
  });

  it("export tronqué (collections coupées en cours de route) : lu sans exception", () => {
    const entier = jeuNormal();
    const tronque = {
      ...entier,
      meals: (entier.meals as unknown[]).slice(0, 3),
      stock: undefined,
      weights: null,
      logs: Object.fromEntries(Object.entries(entier.logs as object).slice(0, 2)),
    };
    const lu = lireExport(tronque);
    expect(lu.meals).toHaveLength(3);
    expect(lu.stock).toEqual([]);
    expect(lu.logs).toHaveLength(2);
  });

  it("champ inconnu et version inconnue ignorés", () => {
    expect(() => lireExport({ version: 99, futur: { a: 1 }, logs: {} })).not.toThrow();
  });
});

describe("lireExport : bornes et erreurs typées", () => {
  it("une racine qui n'est pas un objet est refusée par validation_error", () => {
    for (const brut of [[], "texte", 12, null]) {
      const e = erreurDe(() => lireExport(brut));
      expect(isAppError(e) && e.code).toBe("validation_error");
    }
  });

  it("au-dessus de la limite d'une collection : refusé, limite nommée", () => {
    const trop = Array.from({ length: IMPORT_CARNET.LIMITES_COLLECTIONS.STOCK + 1 }, (_, i) => ({
      id: String(i),
      name: "x",
    }));
    const e = erreurDe(() => lireExport({ stock: trop }));
    expect(isAppError(e) && e.code).toBe("validation_error");
    expect((e as Error).message).toContain("stock");
  });

  it("programme : champs d'exercice et de variante lus un à un, valeurs illisibles écartées", () => {
    const lu = lireExport({
      programmes: [
        {
          id: "p",
          name: "P",
          ex: [
            { id: "a", n: "A", s: 3, lo: 8, kg: -2, rest: "x", g: "dos", unit: "s", chk: 1, ss: "B", ss2: 1, alt: { id: "a2", kg: 20, q: "q", lo: "z" } },
            { id: "b", n: "B", alt: 7 },
          ],
        },
      ],
    });
    expect(lu.programmes[0]?.ex[0]).toEqual({ id: "a", n: "A", s: 3, lo: 8, g: "dos", unit: "s", chk: true, ss: "B", alt: { id: "a2", kg: 20, q: "q" } });
    expect(lu.programmes[0]?.ex[1]).toEqual({ id: "b", n: "B" });
    expect(lu.ecarts.variantesIllisibles).toBe(1);
  });

  it("trop de programmes ou trop d'exercices dans un programme : refusé", () => {
    const programmes = Array.from(
      { length: IMPORT_CARNET.LIMITES_CRENEAUX.JOURNEES_MAX + 1 },
      (_, i) => ({ id: `p${i}`, name: "P", ex: [] }),
    );
    expect(isAppError(erreurDe(() => lireExport({ programmes })))).toBe(true);
    const ex = Array.from(
      { length: IMPORT_CARNET.LIMITES_CRENEAUX.PAR_JOURNEE_MAX + 1 },
      (_, i) => ({ id: `e${i}`, n: "E" }),
    );
    expect(
      isAppError(erreurDe(() => lireExport({ programmes: [{ id: "p", name: "P", ex }] }))),
    ).toBe(true);
  });

  it("texte au-dessus de la taille maximale : refusé avant tout décodage", () => {
    const e = erreurDe(() => lireExportTexte(" ".repeat(IMPORT_CARNET.TAILLE_MAX_OCTETS + 1)));
    expect(isAppError(e) && e.code).toBe("validation_error");
    expect((e as Error).message).toContain("octets");
  });

  it("JSON invalide (fichier coupé) : erreur typée, jamais une trace brute", () => {
    const texte = JSON.stringify(jeuNormal());
    const e = erreurDe(() => lireExportTexte(texte.slice(0, texte.length / 2)));
    expect(isAppError(e) && e.code).toBe("validation_error");
  });

  it("texte valide : même lecture que l'objet", () => {
    const export_ = jeuNormal();
    expect(lireExportTexte(JSON.stringify(export_))).toEqual(lireExport(export_));
  });
});
