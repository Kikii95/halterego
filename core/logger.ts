// Logger structure minimal (pas de dependance lourde). JSON en prod, lisible en dev.
// Jamais de console.log direct dans le code applicatif — passer par ce logger.

type LogLevel = "info" | "warn" | "error";

interface LogFields {
  [key: string]: unknown;
}

function emit(level: LogLevel, message: string, fields?: LogFields): void {
  const isProd = process.env.NODE_ENV === "production";
  const payload = { level, message, ...(fields ?? {}) };
  const line = isProd ? JSON.stringify(payload) : `[${level}] ${message}`;
  if (level === "error") console.error(line, isProd ? "" : (fields ?? ""));
  else if (level === "warn") console.warn(line, isProd ? "" : (fields ?? ""));
  else console.info(line, isProd ? "" : (fields ?? ""));
}

export const logger = {
  info: (message: string, fields?: LogFields) => emit("info", message, fields),
  warn: (message: string, fields?: LogFields) => emit("warn", message, fields),
  error: (message: string, fields?: LogFields) => emit("error", message, fields),
};
