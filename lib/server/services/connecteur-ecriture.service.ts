import { CONNECTEUR_ECRITURE as C } from "@/core/constants";
import { journalRepository } from "../repositories/journal.repo";
import type {
  NoteSeanceEntree,
  PeseeEntree,
  RepasEntree,
  RepasLibreEntree,
  SerieEntree,
  TerminerEntree,
} from "@/lib/validation/connecteur";
import { uuidParCle } from "./connecteur-cle";
import { ajouterLigne, ajouterRepasLibre, enregistrerPesee, remplacerLigne, remplacerRepasLibre } from "./journal-ecriture.service";
import { ecrireNotes, enregistrerSerie, terminerSeance } from "./seance-ecriture.service";

// Écritures du connecteur Claude (ADR-0004 § 4) : chaque outil appelle UNE fonction d'ici, qui dérive l'uuid de la clé
// puis délègue au service de l'appli. Rejouer la même clé ne crée rien de plus : la ligne existante prend l'état de la
// dernière saisie (même clé, même état final), `creee: false` dit qu'elle existait déjà.

export interface ResultatLigne {
  id: string;
  creee: boolean;
}

export async function noterPesee(accountId: string, entree: PeseeEntree): Promise<PeseeEntree> {
  await enregistrerPesee(accountId, entree);
  return entree;
}

export async function ajouterRepasParCle(accountId: string, { cle, ...champs }: RepasEntree): Promise<ResultatLigne> {
  const id = uuidParCle(accountId, C.OUTIL_REPAS, cle);
  const existait = (await journalRepository.findLigne(id)) !== null;
  await (existait ? remplacerLigne : ajouterLigne)(accountId, { id, ...champs });
  return { id, creee: !existait };
}

export async function ajouterRepasLibreParCle(accountId: string, { cle, proteinesG, glucidesG, lipidesG, ...champs }: RepasLibreEntree): Promise<ResultatLigne> {
  const id = uuidParCle(accountId, C.OUTIL_REPAS_LIBRE, cle);
  const existait = (await journalRepository.findLigne(id)) !== null;
  await (existait ? remplacerRepasLibre : ajouterRepasLibre)(accountId, { id, ...champs, proteines: proteinesG, glucides: glucidesG, lipides: lipidesG });
  return { id, creee: !existait };
}

export async function noterSerieParCle(accountId: string, entree: SerieEntree): Promise<{ seanceId: string; serieId: string }> {
  const { cle_seance, cle_serie, programmeId, jourId, debutA, maison, ...serie } = entree;
  const seanceId = uuidParCle(accountId, C.OUTIL_SEANCE, cle_seance);
  const serieId = uuidParCle(accountId, C.OUTIL_SERIE, cle_serie);
  await enregistrerSerie(accountId, {
    seance: { id: seanceId, programmeId, jourId, debutA, maison },
    serie: { id: serieId, ...serie },
  });
  return { seanceId, serieId };
}

export async function terminerSeanceParCle(accountId: string, { cle_seance, finA }: TerminerEntree): Promise<{ seanceId: string }> {
  const seanceId = uuidParCle(accountId, C.OUTIL_SEANCE, cle_seance);
  await terminerSeance(accountId, { seanceId, finA });
  return { seanceId };
}

export async function noterNoteSeance(accountId: string, { cle_seance, id, texte }: NoteSeanceEntree): Promise<{ seanceId: string }> {
  const seanceId = id ?? uuidParCle(accountId, C.OUTIL_SEANCE, cle_seance ?? "");
  await ecrireNotes(accountId, { seanceId, notes: texte });
  return { seanceId };
}
