import bcrypt from "bcryptjs";
import { AUTH } from "@/core/constants";
import { AppError } from "@/core/errors";
import type { UserAccountRecord } from "@/db/schema";
import { firstLoginSchema } from "@/lib/validation/auth";
import { hashSetupToken, isSetupUsable, newSetupToken } from "../setup-token";
import { accountRepository } from "../repositories/account.repo";
import { clearThrottle, isLoginAllowed, recordFailure } from "./throttle.service";

const EMAIL_SHAPE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const EMAIL_MAX_LEN = 254;

export interface AuthUser {
  id: string;
  email: string;
  name: string | null;
}

function toAuthUser(account: UserAccountRecord): AuthUser {
  return { id: account.id, email: account.email, name: account.displayName };
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, AUTH.BCRYPT_ROUNDS);
}

// Meme cout de reponse quand le compte n'existe pas ou n'est pas active (anti-enumeration).
const DUMMY_HASH = bcrypt.hashSync("halterego-egaliseur", AUTH.BCRYPT_ROUNDS);

// Chemin authorize de next-auth : renvoie l'utilisateur ou null (echec uniforme,
// anti-enumeration) ; applique le throttle par email.
export async function validateCredentials(
  email: string,
  password: string,
): Promise<AuthUser | null> {
  const identifier = `login:${email.toLowerCase()}`;
  if (!(await isLoginAllowed(identifier))) return null;

  const account = await accountRepository.findByEmail(email);
  const ok = await bcrypt.compare(password, account?.passwordHash ?? DUMMY_HASH);
  if (!account?.passwordHash || !ok) {
    await recordFailure(identifier);
    return null;
  }
  await clearThrottle(identifier);
  return toAuthUser(account);
}

// Application mono-utilisateur (ADR-0002) : le compte est cree (ou son lien renouvele) hors de
// l'interface, puis active par un lien de premiere connexion a usage unique. Renvoie le jeton en clair.
export async function inviteOwner(emailRaw: string, timezone = "Europe/Paris"): Promise<{ token: string; created: boolean }> {
  const email = emailRaw.trim().toLowerCase();
  if (!EMAIL_SHAPE.test(email) || email.length > EMAIL_MAX_LEN) {
    throw new AppError("validation_error", "Adresse email invalide.");
  }
  const setup = newSetupToken();
  const existing = await accountRepository.findByEmail(email);
  if (existing) {
    await accountRepository.setSetupToken(existing.id, setup.hash, setup.expiresAt);
    return { token: setup.token, created: false };
  }
  await accountRepository.create({ email, timezone, setupTokenHash: setup.hash, setupExpiresAt: setup.expiresAt });
  return { token: setup.token, created: true };
}

// Premiere connexion : le lien doit exister et ne pas avoir expire ; il est consomme ici.
export async function completeFirstLogin(raw: unknown): Promise<string> {
  const parsed = firstLoginSchema.safeParse(raw);
  if (!parsed.success) {
    throw new AppError("validation_error", parsed.error.issues[0]?.message ?? "Saisie invalide.");
  }
  const account = await accountRepository.findBySetupHash(hashSetupToken(parsed.data.token));
  if (!account || !isSetupUsable(account.setupExpiresAt)) {
    throw new AppError("validation_error", "Lien invalide ou expiré.");
  }
  await accountRepository.completeSetup(account.id, await hashPassword(parsed.data.password));
  return account.email;
}

// Adresse de connexion du compte. Mot de passe actuel exige ; une adresse deja prise renvoie un
// message generique (pas d'enumeration des comptes).
export async function changeAccountEmail(accountId: string, current: string, nextRaw: string): Promise<string> {
  const account = await accountRepository.findById(accountId);
  if (!account) throw new AppError("not_found", "Compte introuvable.");
  if (!account.passwordHash || !(await bcrypt.compare(current, account.passwordHash))) {
    throw new AppError("validation_error", "Mot de passe actuel incorrect.");
  }
  const next = nextRaw.trim().toLowerCase();
  if (!EMAIL_SHAPE.test(next) || next.length > EMAIL_MAX_LEN) {
    throw new AppError("validation_error", "Adresse email invalide.");
  }
  if (next === account.email) return next;
  const taken = await accountRepository.findByEmail(next);
  if (taken && taken.id !== accountId) throw new AppError("conflict", "Cette adresse ne peut pas être utilisée.");
  await accountRepository.updateEmail(accountId, next);
  return next;
}

export async function getAccountEmail(accountId: string): Promise<string | null> {
  return (await accountRepository.findById(accountId))?.email ?? null;
}
