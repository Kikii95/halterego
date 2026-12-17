import type { McpServer } from "@modelcontextprotocol/server";
import { ecrireProgrammePerso } from "@/lib/server/services/programmes.service";
import { choisirProgrammeActif, ecrireExercicePerso } from "@/lib/server/services/programmes-edition.service";
import { ecrireVersionMaison } from "@/lib/server/services/version-maison.service";
import { ecrireProposition } from "@/lib/server/services/propositions.service";
import {
  choisirProgrammeEntreeSchema,
  exercicePersoEntreeSchema,
  programmeEntreeSchema,
  propositionAEcrireSchema,
  versionMaisonEntreeSchema,
} from "@/lib/validation/connecteur";
import { enregistrerEcriture } from "./definir";

// Outils d'écriture des programmes et exercices personnels, du programme actif et des séances à proposer (ADR-0004 § 4,
// ADR-0005 points 1 et 7). L'identifiant de la ligne est sa clé : le même identifiant rejoué ne crée rien de plus.

export function enregistrerEcritureProgrammes(server: McpServer): void {
  enregistrerVersionMaison(server);
  enregistrerEcriture(
    server,
    {
      nom: "ecrire_programme",
      titre: "Écrire un programme personnel",
      description:
        "Crée un programme personnel (id perso-… ; un programme déjà présent n'est jamais réécrit). Entrées : id, nom, description, seancesParSemaine, jours (jourId, nom, creneaux avec exerciceId du catalogue, maison facultatif : créneaux de la version maison).",
    },
    programmeEntreeSchema,
    async (accountId, programme) => ({ id: programme.id, creee: await ecrireProgrammePerso(accountId, programme) }),
  );
  enregistrerEcriture(
    server,
    {
      nom: "ecrire_exercice_perso",
      titre: "Écrire un exercice personnel",
      description:
        "Crée un exercice personnel, ou remplace sa fiche s'il existe (id perso-… ; le même id rejoué donne le même état final, sans doublon). Entrées : id, nom, primaires (muscles), secondaires, materiel, polyarticulaire, unite (reps ou s), aCocher.",
    },
    exercicePersoEntreeSchema,
    async (accountId, exercice) => ({ id: exercice.id, creee: await ecrireExercicePerso(accountId, exercice) }),
  );
  enregistrerEcriture(
    server,
    {
      nom: "choisir_programme",
      titre: "Choisir le programme actif",
      description:
        "Fait de ce programme le programme suivi (un programme du code ou un programme personnel, vu par lire_programmes). Le rejouer ne change rien. Entrée : programmeId.",
    },
    choisirProgrammeEntreeSchema,
    async (accountId, { programmeId }) => {
      await choisirProgrammeActif(accountId, programmeId);
      return { programmeId };
    },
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

function enregistrerVersionMaison(server: McpServer): void {
  enregistrerEcriture(
    server,
    {
      nom: "ecrire_version_maison",
      titre: "Écrire la version maison d'une journée",
      description:
        "Pose ou remplace la version maison au poids du corps d'une journée d'un programme personnel (jamais un programme du code ; le même appel rejoué donne le même état). Les exercices viennent du catalogue : crée d'abord les absents par ecrire_exercice_perso (materiel poids-du-corps). Entrées : programmeId, jourId, creneaux (mêmes champs qu'un créneau de ecrire_programme).",
    },
    versionMaisonEntreeSchema,
    (accountId, saisie) => ecrireVersionMaison(accountId, saisie),
  );
}
