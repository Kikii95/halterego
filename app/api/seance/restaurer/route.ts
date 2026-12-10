import { ecritureAuthentifiee } from "@/lib/server/ecriture-api";
import { restaurerSeance } from "@/lib/server/services/seance-ecriture.service";

// Annule une suppression : corps = le paquet rendu par /api/seance/supprimer. Rejouable sans doublon.
export function POST(req: Request) {
  return ecritureAuthentifiee(req, async (accountId, saisie) => ({ recree: await restaurerSeance(accountId, saisie) }));
}
