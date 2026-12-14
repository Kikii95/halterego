import { ecritureAuthentifiee } from "@/lib/server/ecriture-api";
import { modifierSerie } from "@/lib/server/services/seance-ecriture.service";

// Série corrigée ou ajoutée sur une séance déjà enregistrée : { seanceId, serie }.
export function POST(req: Request) {
  return ecritureAuthentifiee(req, modifierSerie);
}
