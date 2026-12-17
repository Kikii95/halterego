import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { SECTIONS_ETUDES } from "@/content/etudes";
import { SectionEtude } from "@/components/etudes/SectionEtude";

const NB_SOURCES_SECTION = 8;
const NB_CONSEILS = 6;
const section = SECTIONS_ETUDES.find((s) => s.id === "complements");

describe("section Compléments alimentaires", () => {
  const html = section ? renderToStaticMarkup(createElement(SectionEtude, { section, rang: 10, contexte: null })) : "";

  it("existe, avec un niveau de preuve variable selon le produit", () => {
    expect(section?.niveau).toBe("variable");
    expect(html).toContain("Variable selon le produit");
  });

  it("rend ses deux tableaux, le second sans colonne d'avis", () => {
    expect(html).toContain("Repères : Compléments alimentaires");
    expect(html).toContain("Les types de protéines en poudre");
    expect(html).toContain("Ce qui compte, c&#x27;est la quantité sur la journée.");
    expect(section?.reperesSecondaires?.tableau.colonnes).not.toContain("Avis");
    expect(html.match(/<table/g)).toHaveLength(2);
  });

  it("rend ses conseils avec leur libellé en tête de ligne", () => {
    expect(section?.conseils).toHaveLength(NB_CONSEILS);
    expect(html).toContain("<dt>Créatine</dt>");
    expect(html).toContain("<dt>Inutile pour toi</dt>");
  });

  it("rend ses huit sources, numérotées à la suite des autres", () => {
    expect(section?.sources).toHaveLength(NB_SOURCES_SECTION);
    for (const s of section?.sources ?? []) expect(html).toContain(`>[${s.numero}]</span>`);
  });
});
