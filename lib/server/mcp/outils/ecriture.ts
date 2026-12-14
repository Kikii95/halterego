import type { McpServer } from "@modelcontextprotocol/server";
import {
  ajouterRepasLibreParCle,
  ajouterRepasParCle,
  noterNoteSeance,
  noterPesee,
  noterSerieParCle,
  terminerSeanceParCle,
} from "@/lib/server/services/connecteur-ecriture.service";
import {
  noteSeanceEntreeSchema,
  peseeEntreeSchema,
  repasEntreeSchema,
  repasLibreEntreeSchema,
  serieEntreeSchema,
  terminerEntreeSchema,
} from "@/lib/validation/connecteur";
import { enregistrerEcriture } from "./definir";

// Outils d'écriture du journal et de l'entraînement (ADR-0004 § 4). Chacun appelle un service ; rejouer une clé ne crée rien.

export function enregistrerEcritureJournal(server: McpServer): void {
  enregistrerEcriture(
    server,
    {
      nom: "noter_pesee",
      titre: "Noter une pesée",
      description: "Enregistre le poids d'un jour (une pesée par jour : la nouvelle remplace la précédente). Entrées : jour AAAA-MM-JJ, poidsKg.",
    },
    peseeEntreeSchema,
    (accountId, pesee) => noterPesee(accountId, pesee),
  );
  enregistrerEcriture(
    server,
    {
      nom: "ajouter_repas",
      titre: "Ajouter un aliment au repas",
      description:
        "Ajoute un aliment au journal. Entrées : cle (clé unique de ce repas, 1 à 64 caractères a-z 0-9 -, la même clé rejouée ne crée rien), jour, repas, source et ref (rendues par chercher_aliment), quantiteG.",
    },
    repasEntreeSchema,
    (accountId, repas) => ajouterRepasParCle(accountId, repas),
  );
  enregistrerEcriture(
    server,
    {
      nom: "ajouter_repas_libre",
      titre: "Ajouter un repas libre",
      description:
        "Ajoute un repas sans aliment connu. Entrées : cle (clé unique, la même clé rejouée ne crée rien), jour, repas, nom, kcal, proteinesG ; glucidesG et lipidesG facultatifs (absents = inconnus, les totaux les comptent « au moins »).",
    },
    repasLibreEntreeSchema,
    (accountId, repas) => ajouterRepasLibreParCle(accountId, repas),
  );
}

export function enregistrerEcritureEntrainement(server: McpServer): void {
  enregistrerEcriture(
    server,
    {
      nom: "noter_serie",
      titre: "Noter une série",
      description:
        "Enregistre une série ; la première ouvre la séance. Entrées : cle_seance et cle_serie (clés uniques, a-z 0-9 -, rejouées elles corrigent la série sans doublon), programmeId (du code ou personnel), jourId, debutA, exerciceId, position, numero, chargeKg, reps, faiteA (dates ISO 8601 avec fuseau).",
    },
    serieEntreeSchema,
    (accountId, serie) => noterSerieParCle(accountId, serie),
  );
  enregistrerEcriture(
    server,
    { nom: "terminer_seance", titre: "Terminer la séance", description: "Marque une séance comme terminée. Entrées : cle_seance (celle de noter_serie), finA (date ISO 8601 avec fuseau)." },
    terminerEntreeSchema,
    (accountId, fin) => terminerSeanceParCle(accountId, fin),
  );
  enregistrerEcriture(
    server,
    {
      nom: "noter_note_seance",
      titre: "Noter une remarque de séance",
      description: "Remplace les notes d'une séance. Entrées : cle_seance ou id (l'un des deux), texte.",
    },
    noteSeanceEntreeSchema,
    (accountId, note) => noterNoteSeance(accountId, note),
  );
}
