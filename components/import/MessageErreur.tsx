import Link from "next/link";
import type { ReactNode } from "react";
import type { ErreurImport } from "@/lib/import/ecran";

// Une erreur dite en clair, avec sa sortie : le lien du geste à faire, ou un bouton pour réessayer. Rien d'alarmant, le texte seul est en alerte.
export function MessageErreur({ erreur, reessayer }: { erreur: ErreurImport; reessayer?: ReactNode }) {
  return (
    <div className="import-erreur" role="alert">
      <p className="import-erreur__texte">{erreur.message}</p>
      {erreur.action ? (
        <Link href={erreur.action.href} className="import-lien">
          {erreur.action.libelle}
        </Link>
      ) : (
        reessayer
      )}
    </div>
  );
}
