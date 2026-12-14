import Link from "next/link";
import { prerequisManquants } from "@/lib/import/ecran";

const EXPLICATION = {
  consentement: "Le consentement aux données de santé n'est pas donné : repas, pesées et séances en font partie, rien n'est écrit sans lui.",
  profil: "Le profil n'est pas créé : le carnet n'a ni sexe, ni niveau d'activité, ni objectif, il faut les renseigner d'abord.",
} as const;

// Les prérequis qui manquent, chacun avec la page où le régler. L'import reste fermé tant qu'il en manque un.
export function PrerequisImport({ prerequis }: { prerequis: { profil: boolean; consentement: boolean } }) {
  const actions = prerequisManquants(prerequis);
  if (actions.length === 0) return null;
  return (
    <div className="import-erreur" role="alert">
      <p className="import-erreur__texte">Avant d'importer :</p>
      <ul className="import-prerequis">
        {!prerequis.consentement ? <li>{EXPLICATION.consentement}</li> : null}
        {!prerequis.profil ? <li>{EXPLICATION.profil}</li> : null}
      </ul>
      <div className="import-actions">
        {actions.map((a) => (
          <Link key={a.href} href={a.href} className="import-lien">
            {a.libelle}
          </Link>
        ))}
      </div>
    </div>
  );
}
