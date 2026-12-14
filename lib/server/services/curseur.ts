import { z } from "zod";
import { AppError } from "@/core/errors";
import type { PositionSeance } from "../repositories/seance.repo";

// Curseur opaque de l'historique : la position de la dernière séance rendue, encodée en base64url.
// Il ne porte aucun droit : le compte vient toujours de l'appelant, jamais du curseur.

const MESSAGE_CURSEUR = "Curseur invalide : reprends celui de la page précédente";

const positionSchema = z.object({ d: z.iso.datetime({ offset: true }), i: z.uuid() });

export function encoderCurseur(position: PositionSeance): string {
  return Buffer.from(JSON.stringify({ d: position.debutA.toISOString(), i: position.id }), "utf8").toString("base64url");
}

export function decoderCurseur(curseur: string): PositionSeance {
  try {
    const lu = positionSchema.parse(JSON.parse(Buffer.from(curseur, "base64url").toString("utf8")));
    return { debutA: new Date(lu.d), id: lu.i };
  } catch {
    throw new AppError("validation_error", MESSAGE_CURSEUR);
  }
}
