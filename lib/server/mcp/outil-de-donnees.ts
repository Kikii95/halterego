import { CONNECTEUR } from "@/core/constants";
import { isAppError, toErrorCode } from "@/core/errors";
import { logger } from "@/core/logger";
import { exigerConsentementConnecteur } from "@/lib/server/services/consent.service";
import { serialiserBorne } from "./reponse";

export type ResultatOutil = {
  content: { type: "text"; text: string }[];
  isError?: true;
};

export const MESSAGE_ERREUR_OUTIL = "erreur interne du connecteur";

const texte = (text: string, isError?: true): ResultatOutil => ({
  content: [{ type: "text", text }],
  ...(isError ? { isError } : {}),
});

// Journal d'accès (ADR-0004 § 5) : le nom de l'outil et son issue, jamais un argument ni un résultat.
function journaliser(outil: string | undefined, erreur?: unknown): void {
  const echec = erreur !== undefined;
  logger.info("mcp-outil", {
    evt: "mcp-outil",
    outil: outil ?? null,
    statut: echec ? CONNECTEUR.STATUT_OUTIL_ERREUR : CONNECTEUR.STATUT_OUTIL_OK,
    ...(echec ? { code: toErrorCode(erreur) } : {}),
  });
}

// Point d'accroche de tout outil qui lit ou ecrit une donnee (ADR-0004 § 6) : resout le compte,
// exige le consentement `claude_connector`, appelle le service, traduit les erreurs typees.
// `ping` ne passe pas par ici.
export function outilDeDonnees<A>(
  compte: () => Promise<string>,
  executer: (accountId: string, args: A) => Promise<unknown>,
  nom?: string,
): (args: A) => Promise<ResultatOutil> {
  return async (args) => {
    try {
      const accountId = await compte();
      await exigerConsentementConnecteur(accountId);
      const reponse = texte(serialiserBorne(await executer(accountId, args)));
      journaliser(nom);
      return reponse;
    } catch (erreur) {
      journaliser(nom, erreur);
      return texte(isAppError(erreur) ? erreur.message : MESSAGE_ERREUR_OUTIL, true);
    }
  };
}
