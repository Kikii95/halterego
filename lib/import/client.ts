import { IMPORT_ECRAN, IMPORT_CARNET_ECRITURE } from "@/core/constants";
import type { ApercuImport, ResultatImport } from "@/lib/server/services/import-carnet.service";
import { ERREUR_RESEAU, erreurDepuisStatut, type ErreurImport, type ExportCarnet } from "./ecran";

// Couche d'appel de l'écran d'import : un seul point qui parle à la route. Le fichier part tel quel et n'est jamais gardé
// (ni stockage du navigateur, ni cache : `no-store`).

export type ReponseImport<T> = { ok: true; resultat: T } | { ok: false; erreur: ErreurImport };

const MESSAGE_REPLI = "Réponse illisible du serveur.";

async function envoyer<T>(url: string, corps: unknown): Promise<ReponseImport<T>> {
  let reponse: Response;
  try {
    reponse = await fetch(url, {
      method: "POST",
      cache: "no-store",
      credentials: "same-origin",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(corps),
    });
  } catch {
    return { ok: false, erreur: ERREUR_RESEAU };
  }
  const json = (await reponse.json().catch(() => null)) as { ok?: boolean; resultat?: T; error?: string } | null;
  if (reponse.ok && json?.ok && json.resultat) return { ok: true, resultat: json.resultat };
  return { ok: false, erreur: erreurDepuisStatut(reponse.status, json?.error ?? MESSAGE_REPLI) };
}

// Aperçu chiffré : la route ne touche pas la base.
export function demanderApercu(donnees: ExportCarnet): Promise<ReponseImport<ApercuImport>> {
  const { PARAM_ESSAI, VALEUR_ESSAI } = IMPORT_CARNET_ECRITURE;
  return envoyer<ApercuImport>(`${IMPORT_ECRAN.ENDPOINT}?${PARAM_ESSAI}=${VALEUR_ESSAI}`, { export: donnees });
}

export function lancerImport(donnees: ExportCarnet, reprendreCible: boolean): Promise<ReponseImport<ResultatImport>> {
  return envoyer<ResultatImport>(IMPORT_ECRAN.ENDPOINT, { export: donnees, reprendreCible });
}
