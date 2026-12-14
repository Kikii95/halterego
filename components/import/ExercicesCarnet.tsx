import { Picto } from "@/components/signature/Picto";
import type { RapportImport } from "@/lib/import/carnet/rapport";
import { pluriel } from "@/lib/import/ecran";

type Exercices = RapportImport["exercices"];

interface Ligne {
  cle: string;
  nom: string;
  vers: string;
  raison: string;
}

function Liste({ titre, lignes, ouvert }: { titre: string; lignes: Ligne[]; ouvert?: boolean }) {
  return (
    <details className="depli" open={ouvert}>
      <summary className="depli__titre">
        {titre} <span className="chiffre depli__nombre">{lignes.length}</span>
        <Picto nom="bas" className="depli__chevron" aria-hidden />
      </summary>
      <ul className="depli__liste">
        {lignes.map((l) => (
          <li key={l.cle} className="depli__ligne">
            <span className="chiffre depli__nom">{l.nom}</span>
            <span className="depli__vers">{l.vers}</span>
            <span className="depli__raison">{l.raison}</span>
          </li>
        ))}
      </ul>
    </details>
  );
}

// Les exercices du carnet : ceux reconnus dans le catalogue (avec la raison de l'équivalence) et ceux gardés à part
// comme exercices personnels (jamais d'équivalence par supposition).
export function ExercicesCarnet({ exercices }: { exercices: Exercices }) {
  const { fusionnes, gardesAPart } = exercices;
  if (fusionnes.length === 0 && gardesAPart.length === 0) return null;
  return (
    <div className="depli__groupe">
      <p className="import-aide">
        {pluriel(fusionnes.length, "exercice reconnu", "exercices reconnus")} dans le catalogue,{" "}
        {pluriel(gardesAPart.length, "gardé à part", "gardés à part")} en exercices personnels : dans le doute, rien n'est fusionné.
      </p>
      {fusionnes.length > 0 ? (
        <Liste
          titre="Reconnus dans le catalogue"
          lignes={fusionnes.map((f) => ({ cle: f.carnetId, nom: f.carnetId, vers: `→ ${f.catalogueId}`, raison: f.raison }))}
        />
      ) : null}
      {gardesAPart.length > 0 ? (
        <Liste
          titre="Gardés à part"
          lignes={gardesAPart.map((g) => ({ cle: g.carnetId, nom: g.carnetId, vers: `→ ${g.exerciceId}`, raison: g.raison }))}
        />
      ) : null}
    </div>
  );
}
