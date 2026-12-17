import { AppError } from "@/core/errors";
import type { JourProgramme } from "./types";

// Version maison d'une journée : une autre liste de créneaux, même identifiant et même nom (ADR-0006).

export function aUneVersionMaison(jour: JourProgramme): boolean {
  return (jour.maison?.length ?? 0) > 0;
}

// La journée telle qu'on la fait à cet endroit : en salle, elle-même ; à la maison, ses créneaux maison à la place.
export function jourDuLieu(jour: JourProgramme, maison: boolean): JourProgramme {
  if (!maison) return jour;
  if (!jour.maison || !aUneVersionMaison(jour)) throw new AppError("validation_error", `Journée ${jour.id} sans version maison`);
  return { id: jour.id, nom: jour.nom, creneaux: jour.maison };
}
