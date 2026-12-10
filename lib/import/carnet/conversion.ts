import { IMPORT_CARNET, PROGRAMME_PERSO } from "@/core/constants";
import type { Fiche } from "@/lib/propositions/fiche";
import { convertirPesees, convertirRepas, convertirStock } from "./conversion-nutrition";
import { convertirSeances } from "./conversion-seances";
import { PROGRAMMES_EMBARQUES } from "./embarques";
import { exercicePerso, jourSemaineIso, traduireProgramme, universExercices } from "./programme";
import { construireRapport } from "./rapport";
import { resoudre } from "./correspondance";
import type {
  ContenuFiche,
  ExercicePersoLigne,
  ExportLu,
  FicheLigne,
  PlanningLigne,
  ProgrammePersoLigne,
  ReglagesLus,
} from "./types";
import type { RapportImport } from "./rapport";
import type { PeseeLigne, ProduitLigne, RepasLigne, SeanceLigne, SerieLigne } from "./types";

// Export lu → lignes prêtes pour les dépôts + rapport (ADR-0005 § 8). Aucune écriture, aucun accès base :
// le service décide quoi écrire (aperçu ou transaction) et ajoute l'identifiant du compte.

export interface ReglagesProposes {
  tourBrasCm: number | null;
  // Cible et bonus du carnet : proposés à part, jamais appliqués d'office.
  cibleCarnet: { kcal: number | null; proteinesG: number | null; bonusKcal: number | null } | null;
}

export interface Conversion {
  programme: ProgrammePersoLigne;
  exercicesPerso: ExercicePersoLigne[];
  planning: PlanningLigne[];
  seances: SeanceLigne[];
  series: SerieLigne[];
  repas: RepasLigne[];
  stock: ProduitLigne[];
  pesees: PeseeLigne[];
  seancesAProposer: FicheLigne[];
  reglages: ReglagesProposes;
  rapport: RapportImport;
}

export interface OptionsConversion {
  // Le compte : préfixe les identifiants uniques à toute la base (séances, séries, repas, stock).
  portee?: string;
}

function contenuDeFiche(f: Fiche): ContenuFiche {
  const contenu: ContenuFiche = {
    titre: f.titre,
    regles: f.regles,
    eviter: f.eviter,
    questions: f.questions,
    blocs: f.blocs.map((b) => ({
      nom: b.nom,
      ex: b.ex.map(({ numero: _numero, ...champs }) => champs),
    })),
  };
  for (const c of ["pour", "duree", "chapeau", "note"] as const) {
    const v = f[c];
    if (v) contenu[c] = v;
  }
  return contenu;
}

function convertirFiches(fiches: readonly Fiche[]): FicheLigne[] {
  return fiches.map((f) => {
    const creeA = f.creeA ? new Date(f.creeA) : null;
    const ligne: FicheLigne = {
      id: `${PROGRAMME_PERSO.PREFIXE_CARNET}${f.id}`,
      titre: f.titre,
      contenu: contenuDeFiche(f),
    };
    if (creeA && !Number.isNaN(creeA.getTime())) ligne.creeA = creeA;
    return ligne;
  });
}

function convertirPlanning(
  plan: Record<number, string>,
  cles: ReadonlySet<string>,
  ecarts: ExportLu["ecarts"],
): PlanningLigne[] {
  const lignes: PlanningLigne[] = [];
  for (const [jour, cle] of Object.entries(plan)) {
    if (cles.has(cle))
      lignes.push({
        programmeId: IMPORT_CARNET.PROGRAMME_ID,
        jourSemaine: jourSemaineIso(Number(jour)),
        jourId: cle,
      });
    else ecarts.planningInconnu += 1;
  }
  return lignes.sort((a, b) => a.jourSemaine - b.jourSemaine);
}

function proposerReglages(s: ReglagesLus): ReglagesProposes {
  const cible = s.kcal !== null || s.prot !== null || s.bonus !== null;
  return {
    tourBrasCm: s.arm,
    cibleCarnet: cible
      ? {
          kcal: s.kcal === null ? null : Math.round(s.kcal),
          proteinesG: s.prot === null ? null : Math.round(s.prot),
          bonusKcal: s.bonus === null ? null : Math.round(s.bonus),
        }
      : null,
  };
}

export function convertir(lu: ExportLu, options: OptionsConversion = {}): Conversion {
  const ecarts = lu.ecarts;
  const sourceProgrammes = lu.programmes.length > 0 ? "export" : "embarques";
  const programmesCarnet = lu.programmes.length > 0 ? lu.programmes : PROGRAMMES_EMBARQUES;
  const traduit = traduireProgramme(programmesCarnet, lu.settings.sessions, ecarts);
  const seances = convertirSeances(lu.logs, traduit.positions, options.portee);
  const repas = convertirRepas(lu.meals, options.portee);
  const stock = convertirStock(lu.stock, options.portee);
  const univers = universExercices(programmesCarnet);
  const cites = new Set([...traduit.idsCites, ...seances.idsCites]);
  const exercicesPerso = [...cites]
    .filter((id) => !resoudre(id).fusionne)
    .map((id) => exercicePerso(id, univers.get(id)));
  const planning = convertirPlanning(lu.plan, new Set(programmesCarnet.map((p) => p.cle)), ecarts);
  const conversion = {
    programme: traduit.programme,
    exercicesPerso,
    planning,
    seances: seances.seances,
    series: seances.series,
    repas: repas.repas,
    stock: stock.produits,
    pesees: convertirPesees(lu.weights),
    seancesAProposer: convertirFiches(lu.fiches),
    reglages: proposerReglages(lu.settings),
  };
  const rapport = construireRapport({
    lu,
    conversion,
    cites,
    sourceProgrammes,
    creneauxDeduits: repas.creneauxDeduits,
    stockSansValeurs: stock.sansValeurs,
  });
  return { ...conversion, rapport };
}
