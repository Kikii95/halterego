import type { McpServer } from "@modelcontextprotocol/server";
import { CONNECTEUR } from "@/core/constants";
import pkg from "@/package.json";

export const NOM_OUTIL_PING = "ping";

export function enregistrerPing(server: McpServer): void {
  server.registerTool(
    NOM_OUTIL_PING,
    {
      title: "Ping",
      description: "Vérifie que le connecteur répond. Ne lit ni n'écrit aucune donnée.",
      annotations: { readOnlyHint: true },
    },
    async () => ({
      content: [
        { type: "text", text: `pong · ${CONNECTEUR.NOM_SERVEUR} ${pkg.version} · ${new Date().toISOString()}` },
      ],
    }),
  );
}
