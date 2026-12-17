import type { McpServer } from "@modelcontextprotocol/server";
import { detailProposition, listerPropositions } from "@/lib/server/services/propositions.service";
import { programmesDuCompte } from "@/lib/server/services/programmes.service";
import { propositionEntreeSchema, propositionsEntreeSchema } from "@/lib/validation/connecteur";
import { enregistrerLecture, enregistrerLectureSansEntree } from "./definir";

// Outils de lecture des programmes et des séances à proposer (ADR-0004 § 4, ADR-0005 points 1 et 7).

export function enregistrerLectureProgrammes(server: McpServer): void {
  enregistrerLectureSansEntree(
    server,
    { nom: "lire_programmes", titre: "Lire les programmes", description: "Programmes du code et programmes personnels, avec leurs journées, leurs créneaux et, par journée, la version maison (maison, null sans)." },
    (accountId) => programmesDuCompte(accountId),
  );
  enregistrerLecture(
    server,
    {
      nom: "lire_seances_a_proposer",
      titre: "Lire les séances à proposer",
      description: "Fiches de séances à proposer, la plus récente d'abord. Entrée : recherche sur le titre ou le destinataire, facultative.",
    },
    propositionsEntreeSchema,
    (accountId, { recherche }) => listerPropositions(accountId, recherche === undefined ? {} : { recherche }),
  );
  enregistrerLecture(
    server,
    { nom: "lire_seance_a_proposer", titre: "Lire une séance à proposer", description: "Une fiche de séance à proposer, avec son texte prêt à envoyer. Entrée : id de la fiche." },
    propositionEntreeSchema,
    (accountId, { id }) => detailProposition(accountId, id),
  );
}
