import { count, eq } from "drizzle-orm";
import type { DB } from "@/db/client";
import {
  exercicePerso,
  ligneRepas,
  pesee,
  planningJour,
  produitStock,
  programmePerso,
  seance,
  seanceAProposer,
  serie,
} from "@/db/schema";
import { accountRepository } from "@/lib/server/repositories/account.repo";
import { profilRepository } from "@/lib/server/repositories/profil.repo";
import { setConsent } from "@/lib/server/services/consent.service";

// Comptes fictifs et décompte des lignes d'un compte, pour les tests de l'import du carnet.
export const TABLES_IMPORT = {
  exercicesPerso: exercicePerso,
  programmes: programmePerso,
  planning: planningJour,
  seances: seance,
  series: serie,
  repas: ligneRepas,
  stock: produitStock,
  pesees: pesee,
  seancesAProposer: seanceAProposer,
} as const;

export type DecompteImport = Record<keyof typeof TABLES_IMPORT, number>;

export const PROFIL_IMPORT = {
  sexe: "homme",
  naissance: "2000-01-01",
  tailleCm: 180,
  poidsKg: 80,
  masseGrassePct: null,
  activite: "moderee",
  objectif: "maintien",
  rythmePctSemaine: null,
  kcalManuelle: null,
  proteinesManuellesG: null,
  bonusSeanceKcal: null,
  tourBrasCm: null,
} as const;

export async function decompter(db: DB, accountId: string): Promise<DecompteImport> {
  const resultat = {} as DecompteImport;
  for (const [nom, table] of Object.entries(TABLES_IMPORT) as [keyof DecompteImport, (typeof TABLES_IMPORT)[keyof DecompteImport]][]) {
    const [ligne] = await db.select({ n: count() }).from(table).where(eq(table.accountId, accountId));
    resultat[nom] = ligne?.n ?? 0;
  }
  return resultat;
}

export interface OptionsCompte {
  consentement?: boolean;
  profil?: boolean;
}

export async function creerCompte(db: DB, email: string, options: OptionsCompte = {}): Promise<string> {
  const { id } = await accountRepository.create({ email, passwordHash: "x" }, db);
  if (options.consentement !== false) await setConsent(id, "store_health_data", true);
  if (options.profil !== false) await profilRepository.upsert({ accountId: id, ...PROFIL_IMPORT }, db);
  return id;
}
