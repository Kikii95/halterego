import type { ExerciceSuivi } from "@/lib/server/services/suivi.service";

// Le choix d'un exercice : un formulaire GET natif (aucun script, le lien se partage et se recharge).

export function ChoixExercice({ exercices, choisi }: { exercices: readonly ExerciceSuivi[]; choisi: string }) {
  return (
    <form method="get" action="/suivi/exercice" className="suivi-form">
      <label className="suivi-form__champ">
        <span className="libelle">Exercice</span>
        <select name="exercice" defaultValue={choisi} className="suivi-form__select">
          {exercices.map((e) => (
            <option key={e.id} value={e.id}>
              {e.nom}
            </option>
          ))}
        </select>
      </label>
      <button type="submit" className="suivi-form__bouton">
        Afficher
      </button>
    </form>
  );
}
