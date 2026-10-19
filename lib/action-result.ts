import { isAppError } from "@/core/errors";

// Contrat de retour des Server Actions : { ok, error? } (jamais de throw vers l'UI).
export interface ActionState {
  ok: boolean;
  error?: string;
}

export const ACTION_IDLE: ActionState = { ok: false };

// Enveloppe une mutation : traduit les AppError en message, le reste en message generique.
export async function runAction(fn: () => Promise<void>): Promise<ActionState> {
  try {
    await fn();
    return { ok: true };
  } catch (error) {
    return { ok: false, error: isAppError(error) ? error.message : "Une erreur est survenue" };
  }
}

// Variante avec donnee de retour (ex : options WebAuthn a transmettre a l'appareil).
export interface ActionResult<T> {
  ok: boolean;
  error?: string;
  data?: T;
}

export async function runActionWith<T>(fn: () => Promise<T>): Promise<ActionResult<T>> {
  try {
    return { ok: true, data: await fn() };
  } catch (error) {
    return { ok: false, error: isAppError(error) ? error.message : "Une erreur est survenue" };
  }
}
