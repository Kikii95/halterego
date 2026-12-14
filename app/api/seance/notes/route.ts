import { ecritureAuthentifiee } from "@/lib/server/ecriture-api";
import { ecrireNotes } from "@/lib/server/services/seance-ecriture.service";

// Notes libres d'une séance : { seanceId, notes } ; `null` ou vide les efface. Dernière écriture gagnante.
export function POST(req: Request) {
  return ecritureAuthentifiee(req, (accountId, saisie) => ecrireNotes(accountId, saisie));
}
