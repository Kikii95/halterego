import { nombre } from "@/lib/nutrition";

// Un chiffre clé du bilan : son étiquette, puis la valeur en grand (elle s'allume quand elle change).

export function Valeur({ libelle, kcal, unite = "kcal par jour" }: { libelle: string; kcal: number; unite?: string }) {
  return (
    <>
      <span className="libelle bilan__libelle">{libelle}</span>
      <span key={kcal} className="apercu__chiffre">
        {nombre(kcal)} <span className="unite">{unite}</span>
      </span>
    </>
  );
}
