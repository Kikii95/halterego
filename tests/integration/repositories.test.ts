import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { UserAccountRecord } from "@/db/schema";
import { accountRepository } from "@/lib/server/repositories/account.repo";
import { consentRepository } from "@/lib/server/repositories/consent.repo";
import { erasureRepository } from "@/lib/server/repositories/erasure.repo";
import { profilRepository } from "@/lib/server/repositories/profil.repo";
import { pushRepository } from "@/lib/server/repositories/push.repo";
import { makeTestDb, type TestDb } from "../helpers/test-db";

let ctx: TestDb;
let account: UserAccountRecord;

beforeAll(async () => {
  ctx = await makeTestDb();
  account = await accountRepository.create(
    { email: "owner@example.com", passwordHash: "x", timezone: "Europe/Paris" },
    ctx.db,
  );
});

afterAll(async () => {
  await ctx.close();
});

describe("accountRepository", () => {
  it("retrouve un compte par email sans tenir compte de la casse", async () => {
    const found = await accountRepository.findByEmail("OWNER@example.com", ctx.db);
    expect(found?.id).toBe(account.id);
  });

  it("refuse un second compte avec la meme adresse", async () => {
    await expect(
      accountRepository.create({ email: "Owner@Example.com", passwordHash: "y" }, ctx.db),
    ).rejects.toThrow();
  });
});

describe("premiere connexion", () => {
  it("retrouve le compte par l'empreinte du lien puis consomme le lien", async () => {
    const invited = await accountRepository.create(
      { email: "invite@example.com", setupTokenHash: "a".repeat(64), setupExpiresAt: new Date(Date.now() + 60_000) },
      ctx.db,
    );
    expect(invited.passwordHash).toBeNull();
    expect((await accountRepository.findBySetupHash("a".repeat(64), ctx.db))?.id).toBe(invited.id);
    await accountRepository.completeSetup(invited.id, "hash", ctx.db);
    const after = await accountRepository.findById(invited.id, ctx.db);
    expect(after?.passwordHash).toBe("hash");
    expect(after?.setupTokenHash).toBeNull();
    expect(await accountRepository.findBySetupHash("a".repeat(64), ctx.db)).toBeNull();
  });
});

describe("consentRepository", () => {
  it("garde une seule ligne active par finalite", async () => {
    const base = { accountId: account.id, purpose: "store_health_data" as const, version: "t" };
    await consentRepository.record({ ...base, granted: true }, ctx.db);
    await consentRepository.record({ ...base, granted: false }, ctx.db);
    const active = await consentRepository.listActive(account.id, ctx.db);
    const rows = active.filter((r) => r.purpose === "store_health_data");
    expect(rows).toHaveLength(1);
    expect(rows[0]?.granted).toBe(false);
  });
});

const PROFIL_TEST = {
  sexe: "homme" as const,
  naissance: "2005-03-12",
  tailleCm: 178,
  poidsKg: 75,
  masseGrassePct: null,
  activite: "moderee" as const,
  objectif: "masse" as const,
  rythmePctSemaine: null,
};

describe("profilRepository", () => {
  it("crée puis met à jour la ligne unique du compte", async () => {
    await profilRepository.upsert({ accountId: account.id, ...PROFIL_TEST }, ctx.db);
    await profilRepository.upsert({ accountId: account.id, ...PROFIL_TEST, poidsKg: 76.4, masseGrassePct: 14 }, ctx.db);
    const p = await profilRepository.findByAccount(account.id, ctx.db);
    expect(p?.poidsKg).toBe(76.4);
    expect(p?.masseGrassePct).toBe(14);
    expect(p?.naissance).toBe("2005-03-12");
  });
});

describe("erasureRepository", () => {
  it("efface les donnees mais garde le compte et les consentements", async () => {
    await profilRepository.upsert({ accountId: account.id, ...PROFIL_TEST }, ctx.db);
    await pushRepository.upsertByEndpoint(
      { accountId: account.id, endpoint: "https://push.example/1", p256dh: "k", auth: "a" },
      ctx.db,
    );
    await erasureRepository.deleteAllData(account.id, ctx.db);
    expect(await pushRepository.listActive(account.id, ctx.db)).toHaveLength(0);
    expect(await profilRepository.findByAccount(account.id, ctx.db)).toBeNull();
    expect(await accountRepository.findById(account.id, ctx.db)).not.toBeNull();
    expect(await consentRepository.listActive(account.id, ctx.db)).not.toHaveLength(0);
  });

  it("supprime le compte et tout ce qui en depend", async () => {
    const other = await accountRepository.create({ email: "temp@example.com", passwordHash: "x" }, ctx.db);
    await consentRepository.record(
      { accountId: other.id, purpose: "analytics", granted: true, version: "t" },
      ctx.db,
    );
    await erasureRepository.deleteAccount(other.id, ctx.db);
    expect(await accountRepository.findById(other.id, ctx.db)).toBeNull();
    expect(await consentRepository.listActive(other.id, ctx.db)).toHaveLength(0);
  });
});
