import type { RepereSecondaire } from "@/content/etudes";
import { TableauReperes } from "./TableauReperes";

// Un second tableau sous le premier, avec sa phrase de conclusion.
export function ReperesSecondaires({ reperes }: { reperes: RepereSecondaire }) {
  return (
    <div className="etude-texte">
      <p className="libelle">{reperes.titre}</p>
      <TableauReperes reperes={reperes.tableau} legende={reperes.titre} />
      <p>{reperes.note}</p>
    </div>
  );
}
