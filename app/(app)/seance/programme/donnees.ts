import { requireAccountId } from "@/lib/server/current-user";
import { catalogueDuCompte, programmesDuCompte } from "@/lib/server/services/programmes.service";
import { getProgrammeActif } from "@/lib/server/services/seance.service";

// Ce que lisent les écrans du programme : les programmes du compte (code et personnels), le catalogue d'exercices (code et
// personnels, en liste : une Map ne traverse pas la frontière serveur / client) et le programme actif.
export async function donneesProgramme() {
  const accountId = await requireAccountId();
  const [programmes, catalogue, actif] = await Promise.all([programmesDuCompte(accountId), catalogueDuCompte(accountId), getProgrammeActif(accountId)]);
  return { programmes, exercices: [...catalogue.values()], actif };
}
