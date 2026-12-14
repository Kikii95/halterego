import type { McpServer } from "@modelcontextprotocol/server";
import { ecrireProgrammePerso } from "@/lib/server/services/programmes.service";
import { ecrireProposition } from "@/lib/server/services/propositions.service";
import { programmeEntreeSchema, propositionAEcrireSchema } from "@/lib/validation/connecteur";
import { enregistrerEcriture } from "./definir";

// Outils d'écriture des programmes personnels et des séances à proposer (ADR-0004 § 4, ADR-0005 points 1 et 7).
// L'identifiant de la ligne est sa clé : le même identifiant rejoué ne crée rien de plus.

export function enregistrerEcritureProgrammes(server: McpServer): void {
  enregistrerEcriture(
    server,
    {
      nom: "ecrire_programme",
      titre: "Écrire un programme personnel",
      description:
        "Crée un programme personnel (id perso-… ; un programme déjà présent n'est jamais réécrit). Entrées : id, nom, description, seancesParSemaine, jours (jourId, nom, creneaux avec exerciceId du catalogue).",
    },
    programmeEntreeSchema,
    async (accountId, programme) => ({ id: programme.id, creee: await ecrireProgrammePerso(accountId, programme) }),
  );
  enregistrerEcriture(
    server,
    {
      nom: "ecrire_seance_a_proposer",
      titre: "Écrire une séance à proposer",
      description: "Écrit une fiche de séance à proposer (le même id la met à jour, sans doublon). Entrées : id, titre, contenu (blocs, regles, eviter, questions, pour, duree, chapeau, note).",
    },
    propositionAEcrireSchema,
    (accountId, fiche) => ecrireProposition(accountId, fiche),
  );
}
