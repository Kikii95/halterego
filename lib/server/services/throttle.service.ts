import { AUTH } from "@/core/constants";
import { loginThrottleRepository } from "../repositories/loginThrottle.repo";

function computeLock(failedCount: number): Date | null {
  if (failedCount < AUTH.MAX_LOGIN_ATTEMPTS) return null;
  const over = failedCount - AUTH.MAX_LOGIN_ATTEMPTS;
  const lockMs = Math.min(AUTH.BASE_LOCK_MS * 2 ** over, AUTH.MAX_LOCK_MS);
  return new Date(Date.now() + lockMs);
}

export async function isLoginAllowed(identifier: string): Promise<boolean> {
  const row = await loginThrottleRepository.findByIdentifier(identifier);
  if (!row?.lockedUntil) return true;
  return row.lockedUntil.getTime() <= Date.now();
}

export async function recordFailure(identifier: string): Promise<void> {
  const row = await loginThrottleRepository.findByIdentifier(identifier);
  const now = Date.now();
  const withinWindow = Boolean(
    row && now - row.windowStartedAt.getTime() < AUTH.THROTTLE_WINDOW_MS,
  );
  const failedCount = (withinWindow && row ? row.failedCount : 0) + 1;
  await loginThrottleRepository.upsert({
    identifier,
    failedCount,
    lockedUntil: computeLock(failedCount),
    windowStartedAt: withinWindow && row ? row.windowStartedAt : new Date(),
  });
}

export async function clearThrottle(identifier: string): Promise<void> {
  await loginThrottleRepository.clear(identifier);
}
