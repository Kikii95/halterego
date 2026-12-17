import { describe, expect, it } from "vitest";
import { ANCRE_REGLE, ANCRE_REPERES, ANCRE_SEANCES, ANCRE_SOURCES, SECTIONS_ETUDES, SOURCES } from "@/content/etudes";
import { libelleSource } from "@/lib/etudes/libelle-source";
import { ancreSource, decouperRenvois, numerosCites } from "@/lib/etudes/renvois";
import { entreesSommaire } from "@/lib/etudes/sommaire";

describe("sommaire de l'écran des études", () => {
  const entrees = entreesSommaire(SECTIONS_ETUDES);

  it("porte l'intro, la règle, les dix sections, les séances et les sources, dans cet ordre", () => {
    expect(entrees.map((e) => e.id)).toEqual([
      ANCRE_REPERES,
      ANCRE_REGLE,
      ...SECTIONS_ETUDES.map((s) => s.ancre),
      ANCRE_SEANCES,
      ANCRE_SOURCES,
    ]);
    expect(entrees).toHaveLength(SECTIONS_ETUDES.length + 4);
  });

  it("n'a que des ancres uniques, chacune visée par un lien `#ancre`", () => {
    const ids = entrees.map((e) => e.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const e of entrees) expect(e.href).toBe(`#${e.id}`);
  });

  it("donne à chaque pastille un libellé court non vide, au plus aussi long que le libellé", () => {
    for (const e of entrees) {
      expect(e.court.length).toBeGreaterThan(0);
      expect(e.court.length).toBeLessThanOrEqual(e.libelle.length);
    }
  });
});

describe("renvois et numérotation des sources", () => {
  it("découpe un paragraphe en texte et renvois, sans rien perdre", () => {
    const texte = "Un plateau vers 1,6 g/kg/jour [3]. Un petit bénéfice [4] chez les moins de 65 ans.";
    const segments = decouperRenvois(texte);
    expect(segments.filter((s) => s.type === "renvoi").map((s) => s.numero)).toEqual([3, 4]);
    const recolle = segments.map((s) => (s.type === "texte" ? s.texte : `[${s.numero}]`)).join("");
    expect(recolle).toBe(texte);
  });

  it("rend un texte sans renvoi tel quel, et un texte vide sans segment", () => {
    expect(decouperRenvois("Rien à citer.")).toEqual([{ type: "texte", texte: "Rien à citer." }]);
    expect(decouperRenvois("")).toEqual([]);
  });

  it("ne prend pas un crochet sans nombre pour un renvoi", () => {
    expect(numerosCites(["[a] [ ] [1234] [7]"])).toEqual([7]);
  });

  it("liste les numéros cités une fois, dans l'ordre", () => {
    expect(numerosCites(["[5] puis [2]", "encore [5]"])).toEqual([2, 5]);
  });

  it("numérote les sources de 1 à N sans trou, et chaque numéro a son ancre", () => {
    expect(SOURCES.map((s) => s.numero)).toEqual(SOURCES.map((_, i) => i + 1));
    expect(new Set(SOURCES.map((s) => ancreSource(s.numero))).size).toBe(SOURCES.length);
    expect(ancreSource(12)).toBe("source-12");
  });

  it("ne cite dans le texte d'une section que des sources de cette section", () => {
    for (const s of SECTIONS_ETUDES) {
      const permis = s.sources.map((x) => x.numero);
      for (const n of numerosCites([...s.paragraphes, ...s.limites])) expect(permis, `${s.id} cite [${n}]`).toContain(n);
    }
  });

  it("cite dans chaque section toutes ses sources, et les 19 sources servent au moins une fois", () => {
    for (const s of SECTIONS_ETUDES) {
      expect(numerosCites(s.paragraphes), s.id).toEqual(s.sources.map((x) => x.numero));
    }
    const servies = new Set(SECTIONS_ETUDES.flatMap((s) => s.sources.map((x) => x.numero)));
    expect([...servies].sort((a, b) => a - b)).toEqual(SOURCES.map((s) => s.numero));
  });

  it("ne lie vers l'extérieur que par https", () => {
    for (const s of SOURCES) expect(s.lien.startsWith("https://"), `source ${s.numero}`).toBe(true);
  });

  it("écrit la référence d'une source sans doubler le point après « et al. »", () => {
    expect(libelleSource({ numero: 1, auteurs: "Garthe et al.", annee: 2013, titre: "Titre.", editeur: "PubMed", lien: "https://x.org" })).toBe(
      "Garthe et al. (2013). Titre.",
    );
    expect(libelleSource({ numero: 2, auteurs: "Burke et al.", annee: null, titre: "Titre.", editeur: "RGU", lien: "https://x.org" })).toBe("Burke et al. Titre.");
    for (const s of SOURCES) expect(libelleSource(s), `source ${s.numero}`).not.toContain("..");
  });

  it("ouvre par l'année une source sans auteurs, sans parenthèses ni espace en trop", () => {
    expect(libelleSource({ numero: 3, auteurs: "", annee: 2025, titre: "Titre.", editeur: "PubMed", lien: "https://x.org" })).toBe("2025. Titre.");
    expect(libelleSource({ numero: 4, auteurs: "", annee: null, titre: "Titre.", editeur: "PubMed", lien: "https://x.org" })).toBe("Titre.");
    const essai = SOURCES.find((s) => s.numero === 25);
    expect(essai && libelleSource(essai)).toMatch(/^2025\. Mélange/);
  });
});
