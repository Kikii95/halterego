import type { McpServer, StandardSchemaWithJSON } from "@modelcontextprotocol/server";
import { compteDuConnecteur } from "@/lib/server/services/connecteur.service";
import { outilDeDonnees } from "../outil-de-donnees";

// Enregistre un outil de lecture : annotation `readOnlyHint`, entrée validée par le schéma Zod, puis la garde commune
// (compte, consentement, journal, taille). `executer` appelle UN service.

interface Definition {
  nom: string;
  titre: string;
  description: string;
}

export function enregistrerLecture<E, A>(
  server: McpServer,
  def: Definition,
  entree: StandardSchemaWithJSON<E, A>,
  executer: (accountId: string, args: A) => Promise<unknown>,
): void {
  const appel = outilDeDonnees<A>(compteDuConnecteur, executer, def.nom);
  server.registerTool(
    def.nom,
    { title: def.titre, description: def.description, inputSchema: entree, annotations: { readOnlyHint: true } },
    async (args: A) => appel(args),
  );
}

export function enregistrerLectureSansEntree(
  server: McpServer,
  def: Definition,
  executer: (accountId: string) => Promise<unknown>,
): void {
  const appel = outilDeDonnees<undefined>(compteDuConnecteur, (accountId) => executer(accountId), def.nom);
  server.registerTool(
    def.nom,
    { title: def.titre, description: def.description, annotations: { readOnlyHint: true } },
    async () => appel(undefined),
  );
}

// Enregistre un outil d'écriture (ADR-0004 § 4) : rejouable par sa clé (`idempotentHint`), jamais destructif. Même garde
// que la lecture (compte, consentement, journal). Il n'existe aucun outil de suppression.
export function enregistrerEcriture<E, A>(
  server: McpServer,
  def: Definition,
  entree: StandardSchemaWithJSON<E, A>,
  executer: (accountId: string, args: A) => Promise<unknown>,
): void {
  const appel = outilDeDonnees<A>(compteDuConnecteur, executer, def.nom);
  server.registerTool(
    def.nom,
    {
      title: def.titre,
      description: def.description,
      inputSchema: entree,
      annotations: { readOnlyHint: false, idempotentHint: true, destructiveHint: false },
    },
    async (args: A) => appel(args),
  );
}
