import { SAISIE_SEANCE, SAISIE_UI } from "@/core/constants";

// Les notes de la séance (sensations, douleurs, exercice sauté) : écrites au fil de la séance, envoyées quand on quitte le champ.

interface NotesSeanceProps {
  valeur: string;
  onChange: (texte: string) => void;
  onQuitter: () => void;
}

export function NotesSeance({ valeur, onChange, onQuitter }: NotesSeanceProps) {
  return (
    <div className="notes-seance">
      <label className="libelle" htmlFor="notes-seance">Notes de séance</label>
      <textarea
        id="notes-seance"
        className="notes-seance__champ"
        rows={SAISIE_UI.LIGNES_CHAMP_LONG}
        maxLength={SAISIE_SEANCE.NOTES_MAX_CARACTERES}
        placeholder="Sensations, douleurs, exo sauté…"
        value={valeur}
        onChange={(e) => onChange(e.target.value)}
        onBlur={onQuitter}
      />
    </div>
  );
}
