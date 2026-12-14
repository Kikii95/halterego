import { CONNECTEUR } from "@/core/constants";
import { AppError } from "@/core/errors";

// JSON compact, jamais tronqué : au-delà de la borne, l'outil échoue avec un message qui dit quoi réduire (ADR-0004 § 4).
export function serialiserBorne(valeur: unknown): string {
  const texte = JSON.stringify(valeur) ?? "null";
  if (texte.length > CONNECTEUR.REPONSE_MAX_CARACTERES) {
    throw new AppError("validation_error", CONNECTEUR.MESSAGE_REPONSE_TROP_LONGUE);
  }
  return texte;
}
