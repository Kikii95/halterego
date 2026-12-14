import { SAISIE_UI } from "@/core/constants";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";

// Les champs de l'éditeur : un libellé toujours visible, l'aide sous le champ, l'unité dans le champ (même langage que Profil).

export interface SaisieChamp {
  aide?: string;
  unite?: string;
  nombre?: boolean;
  required?: boolean;
  maxLength?: number;
}

interface ChampProps {
  id: string;
  label: string;
  value: string;
  onChange: (valeur: string) => void;
  saisie?: SaisieChamp;
}

export function ChampTexte({ id, label, value, onChange, saisie = {} }: ChampProps) {
  const { aide, unite, nombre, required, maxLength } = saisie;
  return (
    <div className="champ">
      <Label htmlFor={id}>{label}</Label>
      <div className="champ__saisie">
        <Input
          id={id}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          inputMode={nombre ? "decimal" : undefined}
          autoComplete="off"
          required={required}
          maxLength={maxLength}
          aria-describedby={aide ? `${id}-aide` : undefined}
        />
        {unite ? <span className="unite">{unite}</span> : null}
      </div>
      {aide ? <p id={`${id}-aide`} className="champ__aide">{aide}</p> : null}
    </div>
  );
}

export function ChampLong({ id, label, value, onChange, saisie = {} }: ChampProps) {
  const { aide, maxLength } = saisie;
  return (
    <div className="champ">
      <Label htmlFor={id}>{label}</Label>
      <Textarea id={id} className="champ__long" value={value} onChange={(e) => onChange(e.target.value)} maxLength={maxLength} rows={SAISIE_UI.LIGNES_CHAMP_LONG} aria-describedby={aide ? `${id}-aide` : undefined} />
      {aide ? <p id={`${id}-aide`} className="champ__aide">{aide}</p> : null}
    </div>
  );
}

export interface OptionChoix {
  valeur: string;
  nom: string;
  groupe?: string;
}

interface ChampChoixProps {
  id: string;
  label: string;
  value: string;
  onChange: (valeur: string) => void;
  options: readonly OptionChoix[];
  vide?: string;
  required?: boolean;
}

// Un `<select>` natif : sur téléphone, c'est la feuille de choix du système, la plus sûre au pouce.
export function ChampChoix({ id, label, value, onChange, options, vide, required }: ChampChoixProps) {
  const groupes = [...new Set(options.map((o) => o.groupe ?? ""))];
  return (
    <div className="champ">
      <Label htmlFor={id}>{label}</Label>
      <select id={id} className="champ__choix" value={value} onChange={(e) => onChange(e.target.value)} required={required}>
        {vide ? <option value="">{vide}</option> : null}
        {groupes.map((g) => {
          const dedans = options.filter((o) => (o.groupe ?? "") === g);
          const lignes = dedans.map((o) => <option key={o.valeur} value={o.valeur}>{o.nom}</option>);
          return g === "" ? lignes : <optgroup key={g} label={g}>{lignes}</optgroup>;
        })}
      </select>
    </div>
  );
}

interface ChampInterrupteurProps {
  id: string;
  label: string;
  aide?: string;
  checked: boolean;
  onChange: (valeur: boolean) => void;
}

export function ChampInterrupteur({ id, label, aide, checked, onChange }: ChampInterrupteurProps) {
  return (
    <div className="champ champ--interrupteur">
      <div className="grid gap-1">
        <Label htmlFor={id}>{label}</Label>
        {aide ? <p id={`${id}-aide`} className="champ__aide">{aide}</p> : null}
      </div>
      <Switch id={id} checked={checked} onCheckedChange={onChange} aria-describedby={aide ? `${id}-aide` : undefined} />
    </div>
  );
}
