import { ecritureAuthentifiee } from "@/lib/server/ecriture-api";
import { terminerSeance } from "@/lib/server/services/seance-ecriture.service";

export function POST(req: Request) {
  return ecritureAuthentifiee(req, (accountId, saisie) => terminerSeance(accountId, saisie));
}
