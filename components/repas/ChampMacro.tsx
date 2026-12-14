import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

interface ChampMacroProps {
  id: string;
  libelle: string;
  valeur: string;
  onChange: (valeur: string) => void;
}

export function ChampMacro({ id, libelle, valeur, onChange }: ChampMacroProps) {
  return (
    <div className="champ">
      <Label htmlFor={id}>{libelle}</Label>
      <div className="champ__saisie">
        <Input id={id} inputMode="decimal" autoComplete="off" value={valeur} onChange={(e) => onChange(e.target.value)} />
        <span className="unite">g</span>
      </div>
    </div>
  );
}
