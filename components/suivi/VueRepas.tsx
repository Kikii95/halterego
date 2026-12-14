import Link from "next/link";
import { EmptyState } from "@/components/shared/EmptyState";
import type { SuiviRepasVue } from "@/lib/server/services/suivi.service";
import { ChoixPeriode } from "./ChoixPeriode";
import { EnteteSuivi } from "./EnteteSuivi";
import { GraphiqueRepas } from "./GraphiqueRepas";
import { MoyenneRepas } from "./MoyenneRepas";
import { TableRepas } from "./TableRepas";
import { libelleMois } from "./lecture-repas";

// La vue repas : sept jours ou un mois, la moyenne sur les jours saisis, le détail jour par jour.
export function VueRepas({ vue }: { vue: SuiviRepasVue }) {
  return (
    <div className="grid gap-6 cascade">
      <EnteteSuivi vue="repas" description={vue.mois ? libelleMois(vue.mois) : "Les sept derniers jours"} />
      <ChoixPeriode periode={vue.periode} mois={vue.mois} aujourdHui={vue.aujourdHui} />
      {vue.moyenne.joursSaisis === 0 ? (
        <EmptyState
          title="Aucun repas noté sur cette période"
          description="Un jour sans saisie n'est pas un jour à zéro : il reste en retrait. La moyenne et le détail apparaissent dès le premier repas noté."
          action={
            <Link href="/repas" className="calcul__bouton avant__lien">
              Noter un repas
            </Link>
          }
        />
      ) : (
        <div className="suivi">
          <div className="suivi__colonne">
            <MoyenneRepas moyenne={vue.moyenne} />
            <GraphiqueRepas jours={vue.jours} moyenne={vue.moyenne} />
          </div>
          <TableRepas jours={vue.jours} aujourdHui={vue.aujourdHui} />
        </div>
      )}
    </div>
  );
}
