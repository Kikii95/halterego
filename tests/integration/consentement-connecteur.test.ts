import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import type { DB } from "@/db/client";
import { userAccount } from "@/db/schema";

const testDb = vi.hoisted(() => ({ db: null as DB | null, close: async () => {} }));
vi.mock("@/db/client", async () => {
  const { makeTestDb } = await import("../helpers/test-db");
  const ctx = await makeTestDb();
  testDb.db = ctx.db;
  testDb.close = ctx.close;
  return { db: ctx.db };
});

const { setConsent, getConsentState } = await import("@/lib/server/services/consent.service");
const { outilDeDonnees } = await import("@/lib/server/mcp/outil-de-donnees");
const { MESSAGE_CONSENTEMENT_REQUIS, MESSAGE_CONSENTEMENT_SANTE_REQUIS } = await import("@/core/constants");
const { enregistrerPing } = await import("@/lib/server/mcp/outils/ping");

let moi: string;

beforeAll(async () => {
  const [ligne] = await (testDb.db as DB)
    .insert(userAccount)
    .values({ email: "consentement-connecteur@example.com" })
    .returning({ id: userAccount.id });
  moi = (ligne as { id: string }).id;
  await setConsent(moi, "store_health_data", true);
});

afterAll(async () => {
  await testDb.close();
});

const executer = vi.fn(async (_id: string, args: { n: number }) => ({ double: args.n * 2 }));
const outil = outilDeDonnees(async () => moi, executer);

describe("consentement du connecteur Claude", () => {
  it("est désactivé par défaut", async () => {
    expect((await getConsentState(moi)).claude_connector).toBe(false);
  });

  it("refuse un outil de données sans consentement, sans appeler le service", async () => {
    const res = await outil({ n: 2 });
    expect(res.isError).toBe(true);
    expect(res.content[0]?.text).toBe(MESSAGE_CONSENTEMENT_REQUIS);
    expect(executer).not.toHaveBeenCalled();
  });

  it("laisse ping répondre sans consentement", async () => {
    let appel: (() => Promise<{ content: { text: string }[] }>) | undefined;
    enregistrerPing({
      registerTool: (_nom: string, _cfg: unknown, fn: typeof appel) => {
        appel = fn;
      },
    } as never);
    const res = await (appel as NonNullable<typeof appel>)();
    expect(res.content[0]?.text).toMatch(/^pong/);
  });

  it("permet l'outil avec consentement", async () => {
    await setConsent(moi, "claude_connector", true);
    const res = await outil({ n: 4 });
    expect(res.isError).toBeUndefined();
    expect(JSON.parse(res.content[0]?.text ?? "")).toEqual({ double: 8 });
    expect(executer).toHaveBeenCalledWith(moi, { n: 4 });
  });

  it("refuse de nouveau après retrait", async () => {
    await setConsent(moi, "claude_connector", false);
    const res = await outil({ n: 1 });
    expect(res.isError).toBe(true);
    expect(res.content[0]?.text).toBe(MESSAGE_CONSENTEMENT_REQUIS);
  });

  it("refuse l'outil de données si le consentement santé est retiré, ping reste permis", async () => {
    await setConsent(moi, "claude_connector", true);
    await setConsent(moi, "store_health_data", true);
    expect((await outil({ n: 3 })).isError).toBeUndefined();
    await setConsent(moi, "store_health_data", false);
    executer.mockClear();
    const res = await outil({ n: 3 });
    expect(res.isError).toBe(true);
    expect(res.content[0]?.text).toBe(MESSAGE_CONSENTEMENT_SANTE_REQUIS);
    expect(executer).not.toHaveBeenCalled();
    let appel: (() => Promise<{ content: { text: string }[] }>) | undefined;
    enregistrerPing({ registerTool: (_n: string, _c: unknown, fn: typeof appel) => { appel = fn; } } as never);
    expect((await (appel as NonNullable<typeof appel>)()).content[0]?.text).toMatch(/^pong/);
    await setConsent(moi, "store_health_data", true);
  });

  it("traduit une erreur inattendue sans trace brute", async () => {
    await setConsent(moi, "claude_connector", true);
    const casse = outilDeDonnees(async () => moi, async () => {
      throw new Error("secret interne");
    });
    const res = await casse(undefined);
    expect(res).toMatchObject({ isError: true });
    expect(res.content[0]?.text).not.toContain("secret");
  });
});
