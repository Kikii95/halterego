import { describe, expect, it } from "vitest";
import { CATALOGUE_DU_CODE } from "@/lib/training/catalogue";
import { convertir } from "@/lib/import/carnet/conversion";
import { lireExport } from "@/lib/import/carnet/lecture";
import { fabriquerGraine, fabriquerSeance, jeuNormal } from "./import-carnet-fabrique";

const convertirJeu = (brut: Record<string, unknown>, portee?: string) =>
  convertir(lireExport(brut), { portee });

describe("convertir : jeu normal", () => {
  const c = convertirJeu(jeuNormal());

  it("même export converti deux fois : mêmes identifiants et mêmes lignes", () => {
    const encore = convertirJeu(jeuNormal());
    expect(JSON.stringify(encore)).toBe(JSON.stringify(c));
    expect(new Set(c.series.map((s) => s.id)).size).toBe(c.series.length);
    expect(new Set(c.seances.map((s) => s.id)).size).toBe(c.seances.length);
  });

  it("la portée (le compte) change les identifiants, son absence non", () => {
    const a = convertirJeu(jeuNormal(), "compte-a");
    expect(a.seances[0]?.id).not.toBe(c.seances[0]?.id);
    expect(a.seances[0]?.id).toBe(convertirJeu(jeuNormal(), "compte-a").seances[0]?.id);
  });

  it("comptes du rapport", () => {
    expect(c.rapport.comptes).toMatchObject({
      journees: 3,
      seances: 7,
      repas: 80,
      stock: 12,
      pesees: 21,
      seancesAProposer: 5,
      planning: 3,
    });
    expect(c.rapport.sourceProgrammes).toBe("embarques");
    expect(c.rapport.comptes.series).toBe(c.series.length);
  });

  it("programme carnet-programme : journées dans l'ordre du carnet, avec zone, superset, repos, geste et variante", () => {
    expect(c.programme.id).toBe("carnet-programme");
    expect(c.programme.jours.map((j) => j.id)).toEqual(["dospecs", "bras", "jambes"]);
    expect(c.programme.seancesParSemaine).toBe(3);
    const jambes = c.programme.jours[2]?.creneaux ?? [];
    const adducteur = jambes.find((x) => x.exerciceId === "carnet-add");
    expect(adducteur).toMatchObject({
      superset: "A",
      reposS: 0,
      zone: "Machines",
      series: 2,
      repsMin: 12,
      repsMax: 15,
      chargeDepartKg: 30,
    });
    expect(jambes.find((x) => x.exerciceId === "squat")?.variante).toMatchObject({
      exerciceId: "carnet-gob",
      repsMin: 10,
      repsMax: 15,
      chargeDepartKg: 16,
    });
    expect(jambes.find((x) => x.exerciceId === "squat")?.geste).toContain(
      "squat%20barre%20exercice",
    );
    expect(jambes.find((x) => x.exerciceId === "carnet-warm")).toMatchObject({
      series: 1,
      zone: "Échauffement",
    });
  });

  it("tous les identifiants d'exercice écrits sont au catalogue ou des exercices personnels carnet-…", () => {
    const perso = new Set(c.exercicesPerso.map((e) => e.id));
    const ids = [
      ...c.series.map((s) => s.exerciceId),
      ...c.programme.jours.flatMap((j) => j.creneaux.map((x) => x.exerciceId)),
    ];
    for (const id of ids) expect(CATALOGUE_DU_CODE.has(id) || perso.has(id)).toBe(true);
    for (const id of perso)
      expect(id.startsWith("carnet-") && !CATALOGUE_DU_CODE.has(id)).toBe(true);
  });

  it("exercices fusionnés et gardés à part : la somme tombe juste avec les exercices personnels écrits", () => {
    const { fusionnes, gardesAPart } = c.rapport.exercices;
    expect(fusionnes.map((f) => f.carnetId)).toEqual(
      expect.arrayContaining(["rowa", "poul", "dc", "lat"]),
    );
    expect(gardesAPart.map((g) => g.carnetId)).toEqual(
      expect.arrayContaining(["lcurl", "trac", "dipsb"]),
    );
    expect(gardesAPart).toHaveLength(c.exercicesPerso.length);
    expect(fusionnes.some((f) => f.carnetId === "lext")).toBe(false);
    expect(c.exercicesPerso.find((e) => e.id === "carnet-warm")).toMatchObject({
      aCocher: true,
      materiel: "autre",
      nom: "Échauffement : course 5 min",
    });
    expect(c.exercicesPerso.find((e) => e.id === "carnet-add")?.primaires).toEqual([
      "ischios",
      "fessiers",
    ]);
  });

  it("séance avec variantes cochées : les séries portent l'exercice de la variante, à la position du créneau", () => {
    const seance = c.seances.find(
      (s) =>
        s.jourId === "bras" &&
        s.debutA.getTime() < Date.parse("2026-12-04T00:00:00Z") &&
        s.debutA.getTime() > Date.parse("2026-12-02T00:00:00Z"),
    );
    const series = c.series.filter((s) => s.seanceId === seance?.id);
    const bras = c.programme.jours[1]?.creneaux ?? [];
    const lat = series.find((s) => s.exerciceId === "elevations-laterales");
    expect(lat?.position).toBe(
      bras.findIndex((x) => x.variante?.exerciceId === "elevations-laterales"),
    );
    expect(series.some((s) => s.exerciceId === "elevations-laterales-poulie")).toBe(false);
    expect(series.some((s) => s.exerciceId === "carnet-trac")).toBe(true);
    expect(series.some((s) => s.exerciceId === "carnet-dipsb")).toBe(true);
    expect(c.rapport.ecartes.find((e) => e.raison.includes("variante cochée"))?.nombre).toBe(1);
  });

  it("une case cochée devient une série à 0 × 0, numérotée 1", () => {
    const warm = c.series.filter((s) => s.exerciceId === "carnet-warm");
    expect(warm).toHaveLength(7);
    expect(warm[0]).toMatchObject({ chargeKg: 0, reps: 0, numero: 1 });
  });

  it("numéros de série : 1 à n par exercice, horodatages croissants entre début et fin", () => {
    const seance = c.seances[0];
    const series = c.series.filter((s) => s.seanceId === seance?.id);
    const dev = series.filter((s) => s.exerciceId === "squat").map((s) => s.numero);
    expect(dev).toEqual([1, 2, 3, 4]);
    const instants = series.map((s) => s.faiteA.getTime());
    expect([...instants].sort((a, b) => a - b)).toEqual(instants);
    expect(Math.min(...instants)).toBeGreaterThan(seance?.debutA.getTime() ?? 0);
    expect(Math.max(...instants)).toBeLessThan(seance?.finA?.getTime() ?? 0);
  });

  it("repas : repas libres de 100 g, créneau du carnet traduit, glucides et lipides absents", () => {
    const matin = c.repas.find((r) => r.nom.startsWith("Flocons"));
    expect(matin).toMatchObject({
      repas: "matin",
      source: "libre",
      ref: "libre",
      quantiteG: 100,
      glucides: null,
      lipides: null,
    });
    expect(new Set(c.repas.map((r) => r.repas))).toEqual(
      new Set(["matin", "midi", "collation", "soir"]),
    );
    expect(
      c.repas.every((r) => r.createdAt instanceof Date && !Number.isNaN(r.createdAt.getTime())),
    ).toBe(true);
  });

  it("stock : un produit sans valeurs est gardé à 0 et compté", () => {
    const brocolis = c.stock.find((p) => p.nom.startsWith("Brocolis"));
    expect(brocolis).toMatchObject({ kcal: 0, proteines: 0, categorie: "Fruits & légumes" });
    expect(c.stock.find((p) => p.nom.startsWith("Œufs"))).toMatchObject({
      unite: "œuf",
      quantite: "12",
    });
    expect(c.rapport.ecartes.find((e) => e.collection === "stock")?.nombre).toBe(3);
  });

  it("réglages : tour de bras repris, cible et bonus proposés à part, rien d'appliqué", () => {
    expect(c.reglages).toEqual({
      tourBrasCm: 31,
      cibleCarnet: { kcal: 2700, proteinesG: 130, bonusKcal: 200 },
    });
    expect(Object.keys(c)).not.toContain("profil");
  });

  it("planning : jours de semaine du carnet reportés, ordre croissant", () => {
    expect(c.planning).toEqual([
      { programmeId: "carnet-programme", jourSemaine: 1, jourId: "jambes" },
      { programmeId: "carnet-programme", jourSemaine: 4, jourId: "bras" },
      { programmeId: "carnet-programme", jourSemaine: 6, jourId: "dospecs" },
    ]);
  });

  it("séances à proposer : identifiant préfixé, titre et document sans le numéro d'ordre", () => {
    expect(c.seancesAProposer[0]?.id).toMatch(/^carnet-fiche-/);
    expect(c.seancesAProposer[0]?.contenu.blocs[0]?.ex[0]).toEqual({
      n: "Exercice 1",
      series: "3 × 10",
      repos: "60 s",
      q: "exercice 1",
    });
    expect(c.seancesAProposer[0]?.creeA).toBeInstanceOf(Date);
  });
});

describe("convertir : cas limites", () => {
  it("le dimanche du carnet (0) devient 7 ; un jour qui cite un programme absent est écarté et compté", () => {
    const c = convertirJeu({ plan: { days: { 0: "bras", 2: "fantome" } } });
    expect(c.planning).toEqual([
      { programmeId: "carnet-programme", jourSemaine: 7, jourId: "bras" },
    ]);
    expect(c.rapport.ecartes.find((e) => e.collection === "plan")?.nombre).toBe(1);
  });

  it("exercice inconnu dans une séance : carnet-<id>, exercice personnel créé, placé à la suite du programme", () => {
    const seance = {
      ...fabriquerSeance("2026-12-01", "bras", 0, fabriquerGraine()),
      sets: { mystere: [{ kg: 5, reps: 5, done: true }] },
    };
    const c = convertirJeu({ logs: { "2026-12-01_bras": seance } });
    expect(c.series).toHaveLength(1);
    expect(c.series[0]?.exerciceId).toBe("carnet-mystere");
    expect(c.series[0]?.position).toBe(c.programme.jours[1]?.creneaux.length);
    expect(c.exercicesPerso.find((e) => e.id === "carnet-mystere")).toMatchObject({
      nom: "mystere",
      primaires: [],
    });
    expect(c.rapport.exercices.gardesAPart.find((g) => g.carnetId === "mystere")?.raison).toContain(
      "Absent de la table",
    );
  });

  it("programmes du fichier : ils remplacent les embarqués", () => {
    const programmes = [
      {
        id: "haut",
        name: "Haut",
        ordre: 1,
        ex: [{ z: "Salle" }, { id: "dc", n: "Dév.", s: 3, lo: 6, hi: 10, kg: 20 }],
      },
    ];
    const c = convertirJeu({ programmes, settings: { sessions: 2 } });
    expect(c.rapport.sourceProgrammes).toBe("export");
    expect(c.programme.jours).toHaveLength(1);
    expect(c.programme.seancesParSemaine).toBe(2);
    expect(c.programme.jours[0]?.creneaux[0]).toMatchObject({
      exerciceId: "developpe-couche-halteres",
      zone: "Salle",
      chargeDepartKg: 20,
      reposS: null,
    });
  });

  it("séance sans heure de début : midi de Paris (heure d'été et d'hiver) ; sans fin : une série toutes les deux minutes", () => {
    const sets = {
      dc: [
        { kg: 10, reps: 8, done: true },
        { kg: 10, reps: 8, done: true },
      ],
    };
    const c = convertirJeu({
      logs: {
        "2026-07-01_bras": { date: "2026-07-01", session: "bras", sets },
        "2026-12-01_bras": { date: "2026-12-01", session: "bras", sets },
      },
    });
    expect(c.seances.map((s) => s.debutA.toISOString())).toEqual([
      "2026-07-01T10:00:00.000Z",
      "2026-12-01T11:00:00.000Z",
    ]);
    expect(c.seances[0]?.finA).toBeNull();
    const [a, b] = c.series.filter((s) => s.seanceId === c.seances[0]?.id);
    expect((b?.faiteA.getTime() ?? 0) - (a?.faiteA.getTime() ?? 0)).toBe(120_000);
  });

  it("repas sans créneau lisible : celui de l'heure de Paris, compté", () => {
    const ts = Date.parse("2026-12-01T19:30:00+01:00");
    const c = convertirJeu({
      meals: [
        { id: "a", date: "2026-12-01", name: "Pâtes", kcal: 700, slot: "Brunch", ts },
        { id: "b", date: "2026-12-01", kcal: 200 },
      ],
    });
    expect(c.repas.map((r) => r.repas)).toEqual(["soir", "midi"]);
    expect(c.repas[1]?.nom).toBe("Repas");
    expect(c.rapport.ecartes.find((e) => e.collection === "meals")?.nombre).toBe(2);
  });

  it("séances à proposer : un champ inconnu (ou un nom de tiers hors fiche) n'est pas recopié", () => {
    const c = convertirJeu({
      seances_externes: [
        { id: "x", titre: "T", blocs: [], secret: "mot de passe", contact: "tiers" },
      ],
    });
    expect(JSON.stringify(c.seancesAProposer[0]?.contenu)).not.toContain("tiers");
    expect(c.seancesAProposer[0]?.creeA).toBeUndefined();
  });
});
