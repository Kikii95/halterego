import { IMPORT_CARNET, IMPORT_CARNET_ECRITURE } from "@/core/constants";
import { ecritureAuthentifiee } from "@/lib/server/ecriture-api";
import { traiterImport } from "@/lib/server/services/import-carnet.service";

// Import unique de l'export du carnet : { export, reprendreCible? }. `?essai=1` : aperçu chiffré, rien n'est écrit.
// Réponse : { ok: true, resultat } (aperçu ou comptes écrits) ou { ok: false, error }.
export function POST(req: Request) {
  const { PARAM_ESSAI, VALEUR_ESSAI } = IMPORT_CARNET_ECRITURE;
  const essai = new URL(req.url).searchParams.get(PARAM_ESSAI) === VALEUR_ESSAI;
  return ecritureAuthentifiee(req, (accountId, saisie) => traiterImport(accountId, saisie, essai), {
    octetsMax: IMPORT_CARNET.TAILLE_MAX_OCTETS,
  });
}
