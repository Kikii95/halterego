import { ecritureAuthentifiee } from "@/lib/server/ecriture-api";
import { enregistrerSerie } from "@/lib/server/services/seance-ecriture.service";

// Série notée ou corrigée (rejouable : même id = même série).
export function POST(req: Request) {
  return ecritureAuthentifiee(req, (accountId, saisie) => enregistrerSerie(accountId, saisie));
}
