import { isAppError } from "@/core/errors";
import { exigerConsentementConnecteur } from "@/lib/server/services/consent.service";

export interface ResultatOutil {
  content: { type: "text"; text: string }[];
  isError?: true;
}

export const MESSAGE_ERREUR_OUTIL = "erreur interne du connecteur";

const texte = (text: string, isError?: true): ResultatOutil => ({
  content: [{ type: "text", text }],
  ...(isError ? { isError } : {}),
});

// Point d'accroche de tout outil qui lit ou ecrit une donnee (ADR-0004 § 6) : resout le compte,
// exige le consentement `claude_connector`, appelle le service, traduit les erreurs typees.
// `ping` ne passe pas par ici.
export function outilDeDonnees<A>(
  compte: () => Promise<string>,
  executer: (accountId: string, args: A) => Promise<unknown>,
): (args: A) => Promise<ResultatOutil> {
  return async (args) => {
    try {
      const accountId = await compte();
      await exigerConsentementConnecteur(accountId);
      return texte(JSON.stringify(await executer(accountId, args)));
    } catch (erreur) {
      return texte(isAppError(erreur) ? erreur.message : MESSAGE_ERREUR_OUTIL, true);
    }
  };
}
