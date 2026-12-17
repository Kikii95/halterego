import type { McpServer } from "@modelcontextprotocol/server";
import { AppError } from "@/core/errors";
import { getBilan } from "@/lib/server/services/bilan.service";
import { rechercherAliments } from "@/lib/server/services/aliments.service";
import { getJournee } from "@/lib/server/services/journal.service";
import { lirePesees } from "@/lib/server/services/pesees.service";
import { getDetailSeance, getEtatSeance, getHistoriquePage } from "@/lib/server/services/seance.service";
import {
  alimentEntreeSchema,
  historiqueEntreeSchema,
  journeeEntreeSchema,
  peseesEntreeSchema,
  seanceEntreeSchema,
} from "@/lib/validation/connecteur";
import { enregistrerLecture, enregistrerLectureSansEntree } from "./definir";

// Outils de lecture du journal, de l'entraînement et du bilan (ADR-0004 § 4). Chacun appelle un service.

export function enregistrerLectureJournal(server: McpServer): void {
  enregistrerLecture(
    server,
    {
      nom: "lire_journee",
      titre: "Lire une journée",
      description: "Repas, apports et cibles d'une journée (aujourd'hui par défaut, jusqu'à 30 jours en arrière). Entrée : jour AAAA-MM-JJ, facultatif.",
    },
    journeeEntreeSchema,
    (accountId, { jour }) => getJournee(accountId, jour),
  );
  enregistrerLecture(
    server,
    {
      nom: "lire_pesees",
      titre: "Lire les pesées",
      description: "Pesées d'une fenêtre de dates, la plus ancienne d'abord. Entrées : du et au (AAAA-MM-JJ), 31 jours au plus.",
    },
    peseesEntreeSchema,
    (accountId, fenetre) => lirePesees(accountId, fenetre),
  );
  enregistrerLecture(
    server,
    {
      nom: "chercher_aliment",
      titre: "Chercher un aliment",
      description: "Aliments connus correspondant à une requête (tes aliments, favoris, récents, puis la base CIQUAL), avec leur référence.",
    },
    alimentEntreeSchema,
    (accountId, { requete }) => rechercherAliments(accountId, requete),
  );
  enregistrerLectureSansEntree(
    server,
    { nom: "lire_bilan", titre: "Lire le bilan", description: "Bilan du dimanche : tendance du poids, cible calorique, suivi de l'entraînement." },
    async (accountId) => {
      const bilan = await getBilan(accountId);
      if (!bilan) throw new AppError("not_found", "Bilan indisponible : le profil n'est pas renseigné");
      return bilan;
    },
  );
}

export function enregistrerLectureEntrainement(server: McpServer): void {
  enregistrerLectureSansEntree(
    server,
    { nom: "lire_etat_seance", titre: "Lire la séance à faire", description: "La séance en cours ou la prochaine à faire, avec les charges proposées. maison : lieu de la séance reprise ; exercicesMaison et dureeMinMaison : version maison de la journée (null sans)." },
    (accountId) => getEtatSeance(accountId),
  );
  enregistrerLecture(
    server,
    {
      nom: "lire_seances",
      titre: "Lire l'historique des séances",
      description: "Historique des séances, les plus récentes d'abord ; maison vaut vrai pour une séance faite à la maison. Entrées : limite (20 par défaut, 50 au plus), curseur rendu par la page précédente.",
    },
    historiqueEntreeSchema,
    (accountId, page) => getHistoriquePage(accountId, page),
  );
  enregistrerLecture(
    server,
    { nom: "lire_seance", titre: "Lire une séance", description: "Détail d'une séance terminée ou en cours : séries, tonnage, records, lieu (maison). Entrée : id de la séance." },
    seanceEntreeSchema,
    async (accountId, { id }) => {
      const detail = await getDetailSeance(accountId, id);
      if (!detail) throw new AppError("not_found", "Séance introuvable");
      return detail;
    },
  );
}
