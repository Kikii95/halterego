import { createMcpHandler } from "mcp-handler";
import { CONNECTEUR } from "@/core/constants";
import { logger } from "@/core/logger";
import { settings } from "@/core/settings";
import pkg from "@/package.json";
import { origineAnthropic, verifierJeton } from "@/lib/server/services/connecteur.service";
import { enregistrerLectureEntrainement, enregistrerLectureJournal } from "./outils/lecture";
import { enregistrerLectureProgrammes } from "./outils/lecture-programmes";
import { enregistrerPing } from "./outils/ping";

type Appel = { methode: string | null; outil: string | null };

const handlerMcp = createMcpHandler(
  (server) => {
    enregistrerPing(server);
    enregistrerLectureJournal(server);
    enregistrerLectureEntrainement(server);
    enregistrerLectureProgrammes(server);
  },
  { serverInfo: { name: CONNECTEUR.NOM_SERVEUR, version: pkg.version } },
);

const json = (statut: number, corps: unknown, entetes?: HeadersInit) =>
  Response.json(corps, { status: statut, headers: entetes });

// Seuls la methode JSON-RPC et le nom de l'outil sont lus : jamais d'argument ni de resultat.
async function lireAppel(req: Request): Promise<Appel> {
  try {
    const corps: unknown = await req.clone().json();
    const message = (Array.isArray(corps) ? corps[0] : corps) as
      | { method?: unknown; params?: { name?: unknown } }
      | null;
    const methode = typeof message?.method === "string" ? message.method : null;
    const outil = typeof message?.params?.name === "string" ? message.params.name : null;
    return { methode, outil: methode === "tools/call" ? outil : null };
  } catch {
    return { methode: null, outil: null };
  }
}

function adresseDistante(req: Request): string | null {
  return req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || null;
}

function journaliser(req: Request, appel: Appel, statut: number, debut: number): void {
  logger.info("mcp", {
    evt: "mcp",
    methode: appel.methode,
    outil: appel.outil,
    statut,
    dureeMs: Date.now() - debut,
    origineAnthropic: origineAnthropic(adresseDistante(req)),
  });
}

let desactiveSignale = false;

export async function traiterMcp(req: Request): Promise<Response> {
  const debut = Date.now();
  const verdict = verifierJeton(req.headers.get("authorization"), settings.mcpTokenSha256);
  if (verdict === "desactive") {
    if (!desactiveSignale) logger.warn("connecteur MCP desactive : MCP_TOKEN_SHA256 absente ou mal formee");
    desactiveSignale = true;
    journaliser(req, { methode: null, outil: null }, CONNECTEUR.STATUT_DESACTIVE, debut);
    return json(CONNECTEUR.STATUT_DESACTIVE, { error: "connecteur désactivé" });
  }
  if (verdict !== "accepte") {
    journaliser(req, { methode: null, outil: null }, CONNECTEUR.STATUT_NON_AUTORISE, debut);
    return json(
      CONNECTEUR.STATUT_NON_AUTORISE,
      { error: "non autorisé" },
      { "WWW-Authenticate": `${CONNECTEUR.SCHEMA_AUTH} realm="${CONNECTEUR.REALM}"` },
    );
  }
  const appel = await lireAppel(req);
  const reponse = await handlerMcp(req);
  journaliser(req, appel, reponse.status, debut);
  return reponse;
}
