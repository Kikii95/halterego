import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { libelleCible, type ReglagesCarnet } from "@/lib/import/ecran-rapport";

interface ChoixCibleProps {
  reglages: ReglagesCarnet;
  reprendre: boolean;
  desactive: boolean;
  onChange: (reprendre: boolean) => void;
}

// Ce que le carnet propose de régler. La cible n'est reprise que si on le demande (décochée par défaut) ; le tour de bras
// ne remplace jamais une valeur déjà là.
export function ChoixCible({ reglages, reprendre, desactive, onChange }: ChoixCibleProps) {
  const { cibleCarnet, tourBrasCm } = reglages;
  if (!cibleCarnet && tourBrasCm === null) return null;
  return (
    <div className="import-reglages">
      {cibleCarnet ? (
        <div className="reglage">
          <div className="import-reglage__texte">
            <Label htmlFor="import-cible">Reprendre la cible du carnet ({libelleCible(cibleCarnet)})</Label>
            <p className="import-aide">
              Elle prendrait la place de la cible calculée et s'afficherait « réglée à la main ». Laissée décochée, la cible calculée reste.
            </p>
          </div>
          <Switch id="import-cible" checked={reprendre} disabled={desactive} onCheckedChange={onChange} />
        </div>
      ) : null}
      {tourBrasCm !== null ? (
        <p className="import-aide">
          Tour de bras du carnet : <span className="chiffre">{tourBrasCm}</span> cm, repris seulement si ton profil n'en a pas encore.
        </p>
      ) : null}
    </div>
  );
}
