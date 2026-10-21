import { ecritureAuthentifiee } from "@/lib/server/ecriture-api";
import { supprimerSerie } from "@/lib/server/services/seance-ecriture.service";

export function POST(req: Request) {
  return ecritureAuthentifiee(req, supprimerSerie);
}
