export async function register(): Promise<void> {
  const { assertRequiredEnv } = await import("./lib/env/required");
  assertRequiredEnv();
}
