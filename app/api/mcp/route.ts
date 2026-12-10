import { traiterMcp } from "@/lib/server/mcp/handler";

// Connecteur MCP distant (ADR-0004) : la porte est la garde du jeton dans l'adaptateur.
// Le segment config doit etre un litteral analysable au build (valeur de CONNECTEUR.DUREE_MAX_S).
export const maxDuration = 60;

export { traiterMcp as GET, traiterMcp as POST, traiterMcp as DELETE };
