// Une migration de prod n'ajoute que : aucune mise a jour ne doit faire perdre une ligne ni une colonne.
// Lu par migrate-deploy.mjs (refus avant toute écriture) et par les tests (refus avant même le commit).
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";

const DESTRUCTIF = [
  [/\bDROP\s+(TABLE|COLUMN|SCHEMA|INDEX|CONSTRAINT|TYPE)\b/i, "suppression"],
  [/\bRENAME\b/i, "renommage"],
  [/\bTRUNCATE\b/i, "vidage de table"],
  [/\bDELETE\s+FROM\b/i, "suppression de lignes"],
  [/\bUPDATE\s+"?\w+"?\s+SET\b/i, "réécriture de lignes"],
  [/\bALTER\s+COLUMN\s+"?\w+"?\s+(SET\s+DATA\s+)?TYPE\b/i, "changement de type"],
];

/** Liste des opérations destructives trouvées dans un fichier SQL (vide = migration additive). */
export function operationsDestructives(sql) {
  return DESTRUCTIF.filter(([motif]) => motif.test(sql)).map(([, nom]) => nom);
}

/** Toutes les migrations du dossier qui ne sont pas additives, avec la raison. */
export async function migrationsDestructives(dossier) {
  const fichiers = (await readdir(dossier)).filter((f) => f.endsWith(".sql")).sort();
  const fautes = [];
  for (const f of fichiers) {
    const trouvees = operationsDestructives(await readFile(path.join(dossier, f), "utf8"));
    if (trouvees.length) fautes.push(`${f} : ${trouvees.join(", ")}`);
  }
  return fautes;
}
