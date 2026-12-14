import { JOURNAL, OPEN_FOOD_FACTS, REPAS_LIBRE, TIME } from "@/core/constants";
import { AppError } from "@/core/errors";
import { alimentDepuisOff, classer, indexer, normaliser, type Aliment, type SourceAliment } from "@/lib/foods";
import { alimentCiqual, rechercherCiqual } from "@/lib/foods/ciqual";
import { alimentPersoSchema } from "@/lib/validation/journal";
import { chercherProduitsOff } from "../off-client";
import { alimentRepository } from "../repositories/aliment.repo";
import { journalRepository } from "../repositories/journal.repo";
import { alimentDeFavori, alimentDeLigne, alimentDeOff, alimentDePerso, cleAliment } from "./aliment-conversions";

// Trouver un aliment : les tiens, puis ceux que tu as déjà notés, puis Ciqual ; Open Food Facts seulement sur demande.

const BONUS_CONNU = 1;

function sansDoublons(aliments: readonly Aliment[]): Aliment[] {
  const vus = new Set<string>();
  return aliments.filter((a) => {
    const cle = cleAliment(a);
    if (vus.has(cle)) return false;
    vus.add(cle);
    return true;
  });
}

export async function rechercherAliments(accountId: string, requete: string): Promise<Aliment[]> {
  const q = requete.trim();
  if (q.length < JOURNAL.RECHERCHE_MIN_CARACTERES) return [];
  const [perso, lignes, favoris] = await Promise.all([
    alimentRepository.listerPerso(accountId),
    journalRepository.dernieresLignes(accountId),
    journalRepository.listerFavoris(accountId),
  ]);
  const connus = sansDoublons([...perso.map(alimentDePerso), ...favoris.map(alimentDeFavori), ...lignes.filter((l) => l.source !== REPAS_LIBRE.SOURCE).map(alimentDeLigne)]);
  const index = connus.map((a) => indexer(a, a.nom, a.source === "perso" ? JOURNAL.BONUS_PERSO : BONUS_CONNU));
  const max = JOURNAL.RECHERCHE_RESULTATS_MAX;
  return sansDoublons([...classer(index, q, max), ...rechercherCiqual(q, max)]).slice(0, max);
}

// Requête identique dans la semaine = réponse du cache, sans appel (limite de 10 recherches par minute).
export async function rechercherOpenFoodFacts(requete: string, maintenant: Date = new Date()): Promise<Aliment[]> {
  const cle = normaliser(requete);
  if (cle.length < JOURNAL.RECHERCHE_MIN_CARACTERES) return [];
  const fraicheur = new Date(maintenant.getTime() - OPEN_FOOD_FACTS.CACHE_JOURS * TIME.MINUTES_PER_DAY * TIME.MS_PER_MINUTE);
  const enCache = await alimentRepository.findRechercheOff(cle, fraicheur);
  if (enCache) {
    const fiches = new Map((await alimentRepository.findOff(enCache)).map((r) => [r.code, alimentDeOff(r)]));
    return enCache.map((c) => fiches.get(c)).filter((a): a is Aliment => a != null);
  }
  const aliments = sansDoublons((await chercherProduitsOff(requete.trim())).map(alimentDepuisOff).filter((a): a is Aliment => a != null));
  await alimentRepository.enregistrerOff(aliments);
  await alimentRepository.enregistrerRechercheOff(cle, aliments.map((a) => a.ref));
  return aliments;
}

// L'aliment relu à sa source : le serveur ne croit jamais les valeurs envoyées par le téléphone.
export async function resoudreAliment(accountId: string, source: SourceAliment, ref: string): Promise<Aliment> {
  const aliment = await lireSource(accountId, source, ref);
  if (!aliment) throw new AppError("not_found", "Aliment introuvable : relance la recherche");
  return aliment;
}

async function lireSource(accountId: string, source: SourceAliment, ref: string): Promise<Aliment | null> {
  if (source === "ciqual") return alimentCiqual(ref);
  if (source === "off") {
    const [r] = await alimentRepository.findOff([ref]);
    return r ? alimentDeOff(r) : null;
  }
  const r = /^[0-9a-f-]{36}$/i.test(ref) ? await alimentRepository.findPerso(ref, accountId) : null;
  return r ? alimentDePerso(r) : null;
}

export async function creerAlimentPerso(accountId: string, saisie: unknown): Promise<Aliment> {
  const parsed = alimentPersoSchema.safeParse(saisie);
  if (!parsed.success) throw new AppError("validation_error", parsed.error.issues[0]?.message ?? "Aliment invalide");
  return alimentDePerso(await alimentRepository.creerPerso({ accountId, ...parsed.data }));
}
