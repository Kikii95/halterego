// Erreurs typees du domaine. Les services levent ces erreurs ; les Server Actions
// les traduisent en { ok: false, error } (jamais de throw remontant a l'UI).

export type AppErrorCode =
  | "validation_error"
  | "not_found"
  | "unauthorized"
  | "forbidden"
  | "conflict"
  | "rate_limited"
  | "internal_error";

export class AppError extends Error {
  readonly code: AppErrorCode;

  constructor(code: AppErrorCode, message: string) {
    super(message);
    this.name = "AppError";
    this.code = code;
  }
}

export function isAppError(value: unknown): value is AppError {
  return value instanceof AppError;
}

export function toErrorCode(value: unknown): AppErrorCode {
  return isAppError(value) ? value.code : "internal_error";
}
