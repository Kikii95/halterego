import { resoudre } from "./correspondance";
import type { Conversion } from "./conversion";
import type { CollectionCarnet, ExportLu } from "./types";

// Rapport de l'import : comptes par collection, ce qui est écarté et pourquoi, exercices fusionnés et gardés à part.

export interface EcartRapport {
  collection: string;
  nombre: number;
  raison: string;
}

export interface ExerciceFusionne {
  carnetId: string;
  catalogueId: string;
  raison: string;
}

export interface ExerciceGardeAPart {
  carnetId: string;
  exerciceId: string;
  raison: string;
}

export interface RapportImport {
  // « export » : programmes du fichier ; « embarques » : le fichier n'en avait pas de lisible, les trois du carnet servent.
  sourceProgrammes: "export" | "embarques";
  comptes: {
    journees: number;
    exercicesPerso: number;
    planning: number;
    seances: number;
    series: number;
    repas: number;
    stock: number;
    pesees: number;
    seancesAProposer: number;
  };
  ecartes: EcartRapport[];
  exercices: { fusionnes: ExerciceFusionne[]; gardesAPart: ExerciceGardeAPart[] };
}

const RAISON_COLLECTION: Record<CollectionCarnet, string> = {
  logs: "séance illisible (date ou programme absent)",
  plan: "jour de planning illisible",
  meals: "repas illisible (identifiant, date ou kcal absents) ou en double",
  stock: "produit illisible (identifiant ou nom absents) ou en double",
  weights: "pesée illisible (date ou poids absents) ou deuxième pesée du même jour",
  programmes: "programme illisible (clé, nom ou exercices absents) ou en double",
  seances_externes:
    "séance à proposer illisible (identifiant, titre ou blocs absents) ou en double",
};

const RAISON_VARIANTE =
  "séances avec une variante cochée : le choix n'est pas gardé, la variante faite reste lisible par l'exercice des séries";

interface Entree {
  lu: ExportLu;
  conversion: Pick<
    Conversion,
    | "programme"
    | "exercicesPerso"
    | "planning"
    | "seances"
    | "series"
    | "repas"
    | "stock"
    | "pesees"
    | "seancesAProposer"
  >;
  cites: ReadonlySet<string>;
  sourceProgrammes: RapportImport["sourceProgrammes"];
  creneauxDeduits: number;
  stockSansValeurs: number;
}

const ecart = (collection: string, nombre: number, raison: string): EcartRapport => ({
  collection,
  nombre,
  raison,
});

function ecartsDeLecture(lu: ExportLu): EcartRapport[] {
  const e = lu.ecarts;
  const parCollection = (Object.keys(e.collections) as CollectionCarnet[]).map((c) =>
    ecart(c, e.collections[c], RAISON_COLLECTION[c]),
  );
  return [
    ...parCollection,
    ecart("logs", e.seriesNonValidees, "séries non validées, jamais faites"),
    ecart(
      "logs",
      e.seriesIllisibles,
      "séries validées mais illisibles (charge ou répétitions mal typées)",
    ),
    ecart("logs", lu.logs.filter((l) => l.varianteNotee).length, RAISON_VARIANTE),
    ecart(
      "programmes",
      e.creneauxIllisibles,
      "exercices de programme illisibles ou sans séries ni répétitions",
    ),
    ecart("programmes", e.variantesIllisibles, "variantes illisibles (sans identifiant)"),
    ecart("plan", e.planningInconnu, "jours de planning qui citent un programme absent"),
    ecart("seances_externes", e.blocsDeFicheEcartes, "blocs ou exercices de fiche illisibles"),
  ];
}

function ecartsDe({ lu, creneauxDeduits, stockSansValeurs }: Entree): EcartRapport[] {
  return [
    ...ecartsDeLecture(lu),
    ecart(
      "meals",
      creneauxDeduits,
      "créneaux inconnus remplacés par celui de l'heure du repas (importés, non écartés)",
    ),
    ecart(
      "stock",
      stockSansValeurs,
      "produits sans kcal ou sans protéines : valeurs mises à 0 (importés, non écartés)",
    ),
  ].filter((x) => x.nombre > 0);
}

function exercicesDe(cites: ReadonlySet<string>): RapportImport["exercices"] {
  const fusionnes: ExerciceFusionne[] = [];
  const gardesAPart: ExerciceGardeAPart[] = [];
  for (const carnetId of [...cites].sort()) {
    const r = resoudre(carnetId);
    if (r.fusionne && r.ligne?.catalogueId) {
      fusionnes.push({ carnetId, catalogueId: r.ligne.catalogueId, raison: r.ligne.raison });
    } else {
      gardesAPart.push({
        carnetId,
        exerciceId: r.exerciceId,
        raison: r.ligne?.raison ?? "Absent de la table de correspondance : gardé à part.",
      });
    }
  }
  return { fusionnes, gardesAPart };
}

export function construireRapport(entree: Entree): RapportImport {
  const c = entree.conversion;
  return {
    sourceProgrammes: entree.sourceProgrammes,
    comptes: {
      journees: c.programme.jours.length,
      exercicesPerso: c.exercicesPerso.length,
      planning: c.planning.length,
      seances: c.seances.length,
      series: c.series.length,
      repas: c.repas.length,
      stock: c.stock.length,
      pesees: c.pesees.length,
      seancesAProposer: c.seancesAProposer.length,
    },
    ecartes: ecartsDe(entree),
    exercices: exercicesDe(entree.cites),
  };
}
