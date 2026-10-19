import {
  generateAuthenticationOptions,
  generateRegistrationOptions,
  verifyAuthenticationResponse,
  verifyRegistrationResponse,
  type AuthenticationResponseJSON,
  type AuthenticatorTransportFuture,
  type PublicKeyCredentialCreationOptionsJSON,
  type PublicKeyCredentialRequestOptionsJSON,
  type RegistrationResponseJSON,
} from "@simplewebauthn/server";
import { PASSKEY } from "@/core/constants";
import { AppError } from "@/core/errors";
import { openChallenge, sealChallenge } from "@/lib/server/passkey-challenge";
import { accountRepository } from "@/lib/server/repositories/account.repo";
import { passkeyRepository } from "@/lib/server/repositories/passkey.repo";
import type { AuthUser } from "@/lib/server/services/auth.service";

type Identity = Pick<AuthUser, "id" | "email">;

// Domaine et origine attendus, deduits de l'hote de la requete : une passkey creee sur
// halterego.vercel.app ne sert que la, une preview a les siennes.
export interface RelyingParty {
  rpID: string;
  origin: string;
}

export function relyingPartyFromHost(host: string | null, proto: string | null): RelyingParty {
  if (!host) throw new AppError("validation_error", "Hôte inconnu");
  const rpID = host.split(":")[0] ?? host;
  const scheme = proto ?? (rpID === "localhost" ? "http" : "https");
  return { rpID, origin: `${scheme}://${host}` };
}

export interface PasskeySummary {
  id: string;
  name: string;
  createdAt: Date;
  lastUsedAt: Date | null;
}

export async function listMyPasskeys(userId: string): Promise<PasskeySummary[]> {
  const rows = await passkeyRepository.listByAccount(userId);
  return rows.map(({ id, name, createdAt, lastUsedAt }) => ({ id, name, createdAt, lastUsedAt }));
}

export async function beginRegistration(
  identity: Identity,
  rp: RelyingParty,
): Promise<{ options: PublicKeyCredentialCreationOptionsJSON; token: string }> {
  if ((await passkeyRepository.countByAccount(identity.id)) >= PASSKEY.MAX_PER_USER) {
    throw new AppError("conflict", "Nombre maximal de passkeys atteint : supprimes-en une.");
  }
  const existing = await passkeyRepository.listByAccount(identity.id);
  const options = await generateRegistrationOptions({
    rpName: PASSKEY.RP_NAME,
    rpID: rp.rpID,
    userName: identity.email,
    userID: new TextEncoder().encode(identity.id),
    attestationType: "none",
    timeout: PASSKEY.TIMEOUT_MS,
    excludeCredentials: existing.map((p) => ({ id: p.id, transports: splitTransports(p.transports) })),
    authenticatorSelection: { residentKey: "required", userVerification: "preferred" },
  });
  return { options, token: sealChallenge(options.challenge, "register", identity.id) };
}

export async function finishRegistration(
  identity: Identity,
  response: RegistrationResponseJSON,
  token: string | undefined,
  rp: RelyingParty,
  name: string,
): Promise<void> {
  const claims = openChallenge(token, "register");
  if (!claims || claims.userId !== identity.id) throw new AppError("validation_error", "Demande expirée, recommence.");
  const result = await verifyRegistrationResponse({
    response,
    expectedChallenge: claims.challenge,
    expectedOrigin: rp.origin,
    expectedRPID: rp.rpID,
    requireUserVerification: false,
  }).catch(() => null);
  if (!result?.verified) throw new AppError("validation_error", "Passkey refusée.");
  const { credential } = result.registrationInfo;
  await passkeyRepository.insert({
    id: credential.id,
    accountId: identity.id,
    publicKey: Buffer.from(credential.publicKey).toString("base64url"),
    counter: credential.counter,
    transports: (credential.transports ?? []).join(","),
    name: name.trim().slice(0, PASSKEY.NAME_MAX_LEN) || "Passkey",
  });
}

export async function beginLogin(
  rp: RelyingParty,
): Promise<{ options: PublicKeyCredentialRequestOptionsJSON; token: string }> {
  const options = await generateAuthenticationOptions({
    rpID: rp.rpID,
    timeout: PASSKEY.TIMEOUT_MS,
    userVerification: "preferred",
  });
  return { options, token: sealChallenge(options.challenge, "login") };
}

// Connexion sans email ni mot de passe : la passkey designe le compte. null = refus (jamais
// de detail : meme message cote UI quelle que soit la cause).
export async function finishLogin(
  response: AuthenticationResponseJSON,
  token: string | undefined,
  rp: RelyingParty,
): Promise<AuthUser | null> {
  const claims = openChallenge(token, "login");
  if (!claims) return null;
  const passkey = await passkeyRepository.findById(response.id);
  if (!passkey) return null;
  const result = await verifyAuthenticationResponse({
    response,
    expectedChallenge: claims.challenge,
    expectedOrigin: rp.origin,
    expectedRPID: rp.rpID,
    credential: {
      id: passkey.id,
      publicKey: new Uint8Array(Buffer.from(passkey.publicKey, "base64url")),
      counter: passkey.counter,
      transports: splitTransports(passkey.transports),
    },
    requireUserVerification: false,
  }).catch(() => null);
  if (!result?.verified) return null;
  await passkeyRepository.touch(passkey.id, result.authenticationInfo.newCounter);
  const account = await accountRepository.findById(passkey.accountId);
  return account ? { id: account.id, email: account.email, name: account.displayName } : null;
}

export async function removePasskey(userId: string, id: string): Promise<void> {
  if (!(await passkeyRepository.remove(userId, id))) throw new AppError("not_found", "Passkey introuvable.");
}

function splitTransports(value: string): AuthenticatorTransportFuture[] {
  return value ? (value.split(",") as AuthenticatorTransportFuture[]) : [];
}
