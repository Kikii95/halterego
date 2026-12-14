import { createHash } from "node:crypto";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { DB } from "@/db/client";

// Outil ajouter_repas_libre du connecteur (ADR-0004 § 4) : glucides et lipides facultatifs, appelés par la route sur un vrai Postgres en mémoire.
const testDb = vi.hoisted(() => ({ db: null as DB | null, close: async () => {} }));
vi.mock("@/db/client", async () => {
  const { makeTestDb } = await import("../helpers/test-db");
  const ctx = await makeTestDb();
  testDb.db = ctx.db;
  testDb.close = ctx.close;
  return { db: ctx.db };
});

const { POST } = await import("@/app/api/mcp/route");
const { accountRepository } = await import("@/lib/server/repositories/account.repo");
const { journalRepository } = await import("@/lib/server/repositories/journal.repo");
const { setConsent } = await import("@/lib/server/services/consent.service");
const { uuidParCle } = await import("@/lib/server/services/connecteur-cle");
const { decalerJour } = await import("@/lib/nutrition");
const { REPAS_LIBRE } = await import("@/core/constants");

const JETON = `hego_mcp_${"v".repeat(43)}`;
const EMAIL = "repas-libre-moi@example.com";
const HIER = decalerJour(new Date().toISOString().slice(0, 10), -1);
const BASE = { jour: HIER, repas: "midi", nom: "Plat macros", kcal: 700, proteinesG: 30 };
let moi: string;

async function rpc(method: string, params: object): Promise<{ result?: { isError?: boolean; tools?: { name: string; inputSchema: { properties: object; required?: string[] } }[] }; error?: unknown }> {
  const headers = { "content-type": "application/json", accept: "application/json, text/event-stream", authorization: `Bearer ${JETON}` };
  const r = await POST(new Request("http://localhost:3000/api/mcp", { method: "POST", headers, body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }) }));
  const brut = await r.text();
  const data = brut.split("\n").find((l) => l.startsWith("data:"));
  return JSON.parse(data ? data.slice("data:".length) : brut);
}

const appeler = (args: Record<string, unknown>) => rpc("tools/call", { name: "ajouter_repas_libre", arguments: args });
const lire = (cle: string) => journalRepository.findLigne(uuidParCle(moi, "ajouter_repas_libre", cle), testDb.db as DB);

beforeAll(async () => {
  vi.stubEnv("MCP_TOKEN_SHA256", createHash("sha256").update(JETON, "utf8").digest("hex"));
  vi.stubEnv("OWNER_EMAIL", EMAIL);
  moi = (await accountRepository.create({ email: EMAIL, passwordHash: "x" }, testDb.db as DB)).id;
  await setConsent(moi, "claude_connector", true);
  await setConsent(moi, "store_health_data", true);
});

afterAll(async () => {
  vi.unstubAllEnvs();
  await testDb.close();
});

beforeEach(() => {
  vi.spyOn(console, "info").mockImplementation(() => undefined);
  vi.spyOn(console, "warn").mockImplementation(() => undefined);
});

describe("ajouter_repas_libre : glucides et lipides", () => {
  it("expose glucidesG et lipidesG dans le schéma d'entrée, facultatifs", async () => {
    const { result } = await rpc("tools/list", {});
    const schema = result?.tools?.find((t) => t.name === "ajouter_repas_libre")?.inputSchema;
    expect(Object.keys(schema?.properties ?? {})).toEqual(expect.arrayContaining(["glucidesG", "lipidesG"]));
    expect(schema?.required ?? []).not.toEqual(expect.arrayContaining(["glucidesG"]));
    expect(schema?.required ?? []).not.toEqual(expect.arrayContaining(["lipidesG"]));
  });

  it("garde les décimales, et le zéro, quand ils sont donnés", async () => {
    expect((await appeler({ ...BASE, cle: "avec", glucidesG: 62.4, lipidesG: 0 })).result?.isError).toBeFalsy();
    expect(await lire("avec")).toMatchObject({ glucides: 62.4, lipides: 0 });
  });

  it("écrit null quand ils manquent", async () => {
    expect((await appeler({ ...BASE, cle: "sans" })).result?.isError).toBeFalsy();
    expect(await lire("sans")).toMatchObject({ glucides: null, lipides: null });
  });

  it("refuse au-delà de la borne, sans rien écrire", async () => {
    const g = await appeler({ ...BASE, cle: "borne-g", glucidesG: REPAS_LIBRE.GLUCIDES_MAX_G + 1 });
    const l = await appeler({ ...BASE, cle: "borne-l", lipidesG: REPAS_LIBRE.LIPIDES_MAX_G + 1 });
    expect([g.error != null || g.result?.isError === true, l.error != null || l.result?.isError === true]).toEqual([true, true]);
    expect([await lire("borne-g"), await lire("borne-l")]).toEqual([null, null]);
  });
});
