import Link from "next/link";
import { EmptyState } from "@/components/shared/EmptyState";
import { decalerJour, jourCourt } from "@/lib/nutrition";
import type { SuiviSeances } from "@/lib/server/services/suivi.service";
import { EnteteSuivi } from "./EnteteSuivi";
import { SemaineCourante } from "./SemaineCourante";
import { SemainesPassees } from "./SemainesPassees";
import { TableauMuscles } from "./TableauMuscles";
import { semaineVide } from "./echelles";

const DERNIER_JOUR_SEMAINE = 6;

// La vue entraînement : la semaine en cours par muscle, les semaines passées, le tableau muscle par semaine.
export function VueEntrainement({ vue }: { vue: SuiviSeances }) {
  const [courante] = vue.semaines;
  if (!courante) return null;
  const mesure = courante.prevues > 0 ? { part: courante.seances / courante.prevues, etiquette: `${courante.seances} / ${courante.prevues} séances` } : null;
  return (
    <div className="grid gap-6 cascade">
      <EnteteSuivi
        vue="entrainement"
        description={`Semaine du ${jourCourt(courante.lundi)} au ${jourCourt(decalerJour(courante.lundi, DERNIER_JOUR_SEMAINE))}`}
        mesure={mesure}
      />
      {semaineVide(vue.semaines) ? (
        <EmptyState
          title="Aucune séance notée sur cette période"
          description="Les séries par muscle, la régularité et le tonnage de chaque semaine s'affichent ici dès la première séance validée."
          action={
            <Link href="/seance" className="calcul__bouton avant__lien">
              Commencer une séance
            </Link>
          }
        />
      ) : (
        <div className="suivi">
          <div className="suivi__colonne">
            <SemaineCourante semaine={courante} repere={vue.repereSeries} />
            <SemainesPassees semaines={vue.semaines} />
          </div>
          <TableauMuscles semaines={vue.semaines} repere={vue.repereSeries} />
        </div>
      )}
    </div>
  );
}
