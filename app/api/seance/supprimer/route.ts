import { ecritureAuthentifiee } from "@/lib/server/ecriture-api";
import { supprimerSeance } from "@/lib/server/services/seance-ecriture.service";

// Suppression d'une séance entière (la suppression d'une série reste sur /api/seance/serie/supprimer).
// Rend `{ ok: true, resultat: paquet }` : le paquet, renvoyé tel quel à /api/seance/restaurer, annule la suppression.
export function POST(req: Request) {
  return ecritureAuthentifiee(req, (accountId, saisie) => supprimerSeance(accountId, saisie));
}
