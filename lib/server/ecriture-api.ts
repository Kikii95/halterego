import { NextResponse } from "next/server";
import { isAppError, toErrorCode, type AppErrorCode } from "@/core/errors";
import { logger } from "@/core/logger";
import { auth } from "@/lib/auth";
import { lireCorpsBorne, CorpsTropGros } from "./corps-borne";
import { hasRequiredConsent } from "./services/consent.service";

// Les écritures rejouées par la file hors ligne (lib/offline/sync.ts). Le code de statut pilote la file :
// 2xx = envoyée, 401 et 5xx = on garde pour plus tard, autre 4xx = refus définitif, on retire.

const STATUT: Record<AppErrorCode, number> = {
  validation_error: 400,
  not_found: 404,
  unauthorized: 401,
  forbidden: 403,
  conflict: 409,
  rate_limited: 429,
  internal_error: 500,
};

const STATUT_CORPS_TROP_GROS = 413;

const refus = (status: number, error: string) => NextResponse.json({ ok: false, error }, { status });

// Une écriture peut rendre un résultat (le paquet d'une suppression annulable) : il part sous la clé `resultat`.
type Ecriture = (accountId: string, saisie: unknown) => Promise<unknown>;

export interface OptionsEcriture {
  // Taille maximale du corps en octets, contrôlée avant toute analyse JSON.
  octetsMax?: number;
}

export async function ecritureAuthentifiee(req: Request, ecrire: Ecriture, options: OptionsEcriture = {}): Promise<Response> {
  const accountId = (await auth())?.user?.id;
  if (!accountId) return refus(STATUT.unauthorized, "Session expirée");
  if (!(await hasRequiredConsent(accountId))) return refus(STATUT.forbidden, "Consentement requis");
  let saisie: unknown;
  try {
    saisie = options.octetsMax === undefined ? await req.json() : JSON.parse(await lireCorpsBorne(req, options.octetsMax));
  } catch (error) {
    if (error instanceof CorpsTropGros) return refus(STATUT_CORPS_TROP_GROS, "Corps trop volumineux");
    return refus(STATUT.validation_error, "Corps JSON invalide");
  }
  try {
    const resultat = await ecrire(accountId, saisie);
    return NextResponse.json(resultat === undefined ? { ok: true } : { ok: true, resultat });
  } catch (error) {
    const code = toErrorCode(error);
    if (code === "internal_error") logger.error("écriture authentifiée en échec", { route: new URL(req.url).pathname });
    return refus(STATUT[code], isAppError(error) ? error.message : "Erreur serveur");
  }
}
