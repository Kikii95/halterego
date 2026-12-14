import { createHash } from "node:crypto";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// Les outils de donnees importent les services, donc le client : le module se charge, mais toute utilisation
// de la base (initialize, tools/list, ping n'y touchent jamais) leve.
vi.mock("@/db/client", () => ({
  db: new Proxy(
    {},
    {
      get() {
        throw new Error("Le connecteur ne doit pas ouvrir de connexion a la base hors outil de donnees.");
      },
    },
  ),
}));

import { POST } from "@/app/api/mcp/route";

const JETON = `hego_mcp_${"t".repeat(43)}`;
const EMPREINTE = createHash("sha256").update(JETON, "utf8").digest("hex");
const URL_MCP = "http://localhost:3000/api/mcp";

function requete(corps: unknown, authorization?: string): Request {
  const headers: Record<string, string> = {
    "content-type": "application/json",
    accept: "application/json, text/event-stream",
  };
  if (authorization) headers.authorization = authorization;
  return new Request(URL_MCP, { method: "POST", headers, body: JSON.stringify(corps) });
}

const INITIALIZE = {
  jsonrpc: "2.0",
  id: 1,
  method: "initialize",
  params: {
    protocolVersion: "2025-06-18",
    capabilities: {},
    clientInfo: { name: "test", version: "0.0.0" },
  },
};
const LISTE = { jsonrpc: "2.0", id: 2, method: "tools/list", params: {} };
const APPEL_PING = { jsonrpc: "2.0", id: 3, method: "tools/call", params: { name: "ping", arguments: {} } };
const AUTORISE = `Bearer ${JETON}`;

async function charge(reponse: Response): Promise<unknown> {
  const texte = await reponse.text();
  const ligneData = texte.split("\n").find((l) => l.startsWith("data:"));
  return JSON.parse(ligneData ? ligneData.slice("data:".length) : texte);
}

describe("POST /api/mcp (lot de preuve, ADR-0004)", () => {
  beforeEach(() => {
    vi.stubEnv("MCP_TOKEN_SHA256", EMPREINTE);
    vi.spyOn(console, "info").mockImplementation(() => undefined);
    vi.spyOn(console, "warn").mockImplementation(() => undefined);
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it("refuse sans en-tete : 401 et WWW-Authenticate", async () => {
    const r = await POST(requete(LISTE));
    expect(r.status).toBe(401);
    expect(r.headers.get("www-authenticate")).toBe('Bearer realm="halterego"');
  });

  it("refuse un mauvais jeton : 401", async () => {
    const r = await POST(requete(LISTE, `Bearer ${JETON}x`));
    expect(r.status).toBe(401);
  });

  it("repond 503 sans variable", async () => {
    vi.stubEnv("MCP_TOKEN_SHA256", "");
    const r = await POST(requete(LISTE, AUTORISE));
    expect(r.status).toBe(503);
    expect(await r.json()).toEqual({ error: "connecteur désactivé" });
  });

  it("accepte initialize : 200", async () => {
    const r = await POST(requete(INITIALIZE, AUTORISE));
    expect(r.status).toBe(200);
  });

  it("liste ping sans toucher la base", async () => {
    const r = await POST(requete(LISTE, AUTORISE));
    expect(r.status).toBe(200);
    const corps = (await charge(r)) as { result: { tools: { name: string }[] } };
    expect(corps.result.tools.map((t) => t.name)).toContain("ping");
  });

  it("repond pong avec le nom, la version et l'heure du serveur", async () => {
    const r = await POST(requete(APPEL_PING, AUTORISE));
    expect(r.status).toBe(200);
    const corps = (await charge(r)) as { result: { content: { text: string }[] } };
    expect(corps.result.content[0]?.text).toMatch(/^pong · HaltèrEgo \d+\.\d+\.\d+ · \d{4}-\d{2}-\d{2}T/);
  });

  it("journalise sans jamais ecrire le jeton ni d'argument", async () => {
    const info = vi.mocked(console.info);
    await POST(requete(APPEL_PING, AUTORISE));
    const sortie = JSON.stringify(info.mock.calls);
    expect(sortie).toContain("ping");
    expect(sortie).not.toContain(JETON);
    expect(sortie).not.toContain(EMPREINTE);
  });
});
