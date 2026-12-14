import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

// Un champ numérique du réglage : libellé toujours visible, unité dans le champ, aide dessous.

interface ChampReglageProps {
  id: string;
  nom: string;
  unite: string;
  valeur: string;
  aide?: string;
  desactive?: boolean;
  onChange: (valeur: string) => void;
}

export function ChampReglage({ id, nom, unite, valeur, aide, desactive = false, onChange }: ChampReglageProps) {
  return (
    <div className="champ">
      <Label htmlFor={id}>{nom}</Label>
      <div className="champ__saisie">
        <Input id={id} inputMode="decimal" autoComplete="off" value={valeur} disabled={desactive} aria-describedby={aide ? `${id}-aide` : undefined} onChange={(e) => onChange(e.target.value)} />
        <span className="unite">{unite}</span>
      </div>
      {aide ? <p id={`${id}-aide`} className="champ__aide">{aide}</p> : null}
    </div>
  );
}
