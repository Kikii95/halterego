import { describe, expect, it } from "vitest";
import { CALCUL_PAR_SECTION, COLONNE_POIDS, NOTE_FIN_ETUDES, SECTIONS_ETUDES, type SectionEtudes } from "@/content/etudes";
import { ENTRAINEMENT, ETUDES_ECRAN } from "@/core/constants";
import { noteFin } from "@/lib/etudes/note-fin";
import { blocPourToi, duree, rapportProteines } from "@/lib/etudes/pour-toi";
import { grammesPour, reperesDuCompte } from "@/lib/etudes/reperes-compte";
import type { ContexteEtudes } from "@/lib/etudes/types";

const COMPTE: ContexteEtudes = {
  kcal: 3137,
  kcalReglee: false,
  bonusKcal: 0,
  depenseKcal: 2899,
  proteinesG: 151,
  proteinesReglees: false,
  poidsKg: 71.3,
  poidsOrigine: "tendance",
};

const section = (id: string): SectionEtudes => {
  const s = SECTIONS_ETUDES.find((x) => x.id === id);
  if (!s) throw new Error(id);
  return s;
};

// Les chiffres personnels écrits dans le carnet : ils ne doivent jamais sortir tels quels.
const CHIFFRES_DU_CARNET = ["64 kg", "2700", "2 700", "2900", "2 900", "130 g", "105", "77 g", "140 g", "Pecs 16", "9 séries"];

describe("quel calcul pour quelle section", () => {
  it("ne nomme que des sections qui existent", () => {
    const ids = SECTIONS_ETUDES.map((s) => s.id);
    for (const id of Object.keys(CALCUL_PAR_SECTION)) expect(ids).toContain(id);
    expect(ids).toContain(COLONNE_POIDS.section);
  });

  it("montre « Pour toi » pour les quatre sections qui ont un calcul, et pour elles seules", () => {
    const avec = SECTIONS_ETUDES.filter((s) => blocPourToi(s, COMPTE) != null).map((s) => s.id);
    expect(avec).toEqual(["surplus", "prot", "volume", "repos"]);
  });

  it("n'affiche aucun bloc calculé pour freq, echec, charge, tempo, superset, complements, avec ou sans compte", () => {
    for (const id of ["freq", "echec", "charge", "tempo", "superset", "complements"]) {
      expect(blocPourToi(section(id), COMPTE), id).toBeNull();
      expect(blocPourToi(section(id), null), id).toBeNull();
    }
  });
});

describe("valeurs de « Pour toi »", () => {
  it("surplus : cible, dépense et écart du compte, avec leur origine", () => {
    const bloc = blocPourToi(section("surplus"), COMPTE);
    const texte = JSON.stringify(bloc);
    expect(texte).toContain("3 137 kcal");
    expect(texte).toContain("+238 kcal");
    expect(texte).toContain("calculée");
    expect(bloc?.lien.href).toBe(ETUDES_ECRAN.ROUTE_PROFIL);
  });

  it("surplus : cible réglée à la main et bonus de séance le disent", () => {
    const bloc = blocPourToi(section("surplus"), { ...COMPTE, kcalReglee: true, bonusKcal: 200 });
    const texte = JSON.stringify(bloc);
    expect(texte).toContain("réglée à la main");
    expect(texte).toContain("Bonus jour de séance");
    expect(texte).toContain("+200 kcal");
  });

  it("surplus : pas de ligne de bonus quand il est nul", () => {
    expect(JSON.stringify(blocPourToi(section("surplus"), COMPTE))).not.toContain("Bonus");
  });

  it("prot : cible, poids de la tendance et rapport g/kg calculés", () => {
    const bloc = blocPourToi(section("prot"), COMPTE);
    const texte = JSON.stringify(bloc);
    expect(texte).toContain("151 g");
    expect(texte).toContain("Poids de ta tendance");
    expect(texte).toContain("71,3 kg");
    expect(texte).toContain("2,1 g/kg");
    expect(texte).toContain("au-dessus du seuil");
  });

  it("prot : sous le seuil, il le dit ; sans pesée, le poids vient du profil", () => {
    const bloc = blocPourToi(section("prot"), { ...COMPTE, proteinesG: 90, poidsOrigine: "profil", proteinesReglees: true });
    const texte = JSON.stringify(bloc);
    expect(texte).toContain("sous le seuil");
    expect(texte).toContain("Poids de ton profil");
    expect(texte).toContain("réglée à la main");
  });

  it("prot : rapport = protéines ÷ poids", () => {
    expect(rapportProteines({ ...COMPTE, proteinesG: 142.6, poidsKg: 71.3 })).toBeCloseTo(2, 5);
  });

  it("volume : le repère de l'appli, pas les séries du carnet", () => {
    const bloc = blocPourToi(section("volume"), COMPTE);
    expect(JSON.stringify(bloc)).toContain(`${ENTRAINEMENT.VOLUME_CIBLE_SERIES.MIN} à ${ENTRAINEMENT.VOLUME_CIBLE_SERIES.MAX} séries`);
    expect(bloc?.lien.href).toBe(ETUDES_ECRAN.ROUTE_PROGRAMME);
  });

  it("repos : les repos de l'appli, sans compte non plus", () => {
    const bloc = blocPourToi(section("repos"), null);
    const valeurs = bloc?.lignes.map((l) => l.valeur);
    expect(valeurs).toEqual(["1 min 30", "2 min 30", "3 min", "+30 s"]);
    expect(bloc?.lien.href).toBe(ETUDES_ECRAN.ROUTE_SEANCE);
  });

  it("sans compte, les blocs qui dépendent du profil disparaissent", () => {
    expect(blocPourToi(section("surplus"), null)).toBeNull();
    expect(blocPourToi(section("prot"), null)).toBeNull();
  });

  it("n'écrit jamais un chiffre ni une phrase du carnet, quel que soit le compte", () => {
    const comptes = [COMPTE, { ...COMPTE, kcal: 2412, proteinesG: 98, poidsKg: 55.5 }, { ...COMPTE, kcalReglee: true, bonusKcal: 150 }];
    for (const compte of comptes) {
      for (const s of SECTIONS_ETUDES) {
        const rendu = JSON.stringify([blocPourToi(s, compte), reperesDuCompte(s, compte).lignes.map((l) => l.cellules)]);
        for (const interdit of CHIFFRES_DU_CARNET) expect(rendu, `${s.id} ${interdit}`).not.toContain(interdit);
        if (s.pourToi) expect(rendu, s.id).not.toContain(s.pourToi);
      }
    }
  });
});

describe("tableau des protéines", () => {
  const prot = section("prot");

  it("recalcule la colonne de grammes sur le poids du compte", () => {
    const { colonnes, lignes } = reperesDuCompte(prot, COMPTE);
    expect(colonnes).toEqual(["Apport", "Pour 71,3 kg", "Avis"]);
    expect(lignes.map((l) => l.cellules[1])).toEqual(["Moins de 86 g", "~114 g", "~143 g", "Plus de 157 g"]);
  });

  it("garde l'avis et la colonne des apports en g/kg, qui valent pour tous", () => {
    const { lignes } = reperesDuCompte(prot, COMPTE);
    expect(lignes.map((l) => l.avis)).toEqual(prot.reperes.lignes.map((l) => l.avis));
    expect(lignes.map((l) => l.cellules[0])).toEqual(prot.reperes.lignes.map((l) => l.cellules[0]));
  });

  it("retire la colonne de grammes sans compte, ligne par ligne", () => {
    const { colonnes, lignes } = reperesDuCompte(prot, null);
    expect(colonnes).toEqual(["Apport", "Avis"]);
    for (const l of lignes) expect(l.cellules).toHaveLength(1);
  });

  it("a pour chaque ligne du tableau un rapport g/kg qui est celui écrit dans la colonne de gauche", () => {
    expect(COLONNE_POIDS.lignes).toHaveLength(prot.reperes.lignes.length);
    COLONNE_POIDS.lignes.forEach((regle, i) => {
      const ecrit = prot.reperes.lignes[i]?.cellules[0] ?? "";
      expect(ecrit.replace(",", ".")).toContain(String(regle.gParKg));
    });
  });

  it("ne touche à aucun autre tableau", () => {
    for (const s of SECTIONS_ETUDES.filter((x) => x.id !== "prot")) expect(reperesDuCompte(s, COMPTE)).toBe(s.reperes);
  });

  it("écrit les grammes avec leur mention", () => {
    expect(grammesPour(70, 1.2, "moins")).toBe("Moins de 84 g");
    expect(grammesPour(70, 2, "environ")).toBe("~140 g");
    expect(grammesPour(70, 2.2, "plus")).toBe("Plus de 154 g");
  });
});

describe("durées et note de fin", () => {
  it("écrit une durée en secondes, en minutes, ou les deux", () => {
    expect(duree(30)).toBe("30 s");
    expect(duree(180)).toBe("3 min");
    expect(duree(90)).toBe("1 min 30");
  });

  it("garde la note du carnet sans sa phrase sur les « Pour toi », et dit ce qu'ils sont ici", () => {
    const note = noteFin();
    expect(NOTE_FIN_ETUDES).toContain("conseils de coach");
    expect(note).not.toContain("conseils de coach");
    expect(note).toContain("d'où l'intérêt de suivre tes propres chiffres.");
    expect(note).toContain("calculs de l'appli appliqués à ton profil");
  });
});
