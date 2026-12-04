// Structured server logs: one JSON line per event in production (easy to ship
// to any log service), a readable line in development.
// Never pass passwords, tokens or raw emails here; use maskEmail() or user ids.

type Level = "debug" | "info" | "warn" | "error";
type Fields = Record<string, unknown>;

const ORDER: Record<Level, number> = {
  debug: 10,
  info: 20,
  warn: 30,
  error: 40,
};
const minLevel: Level =
  (process.env.LOG_LEVEL as Level | undefined) ??
  (process.env.NODE_ENV === "test" ? "warn" : "info");
const pretty = process.env.NODE_ENV !== "production";

function serializeError(error: unknown): Fields {
  if (error instanceof Error) {
    const digest = (error as Error & { digest?: string }).digest;
    return {
      name: error.name,
      message: error.message,
      ...(digest ? { digest } : {}),
      stack: error.stack?.split("\n").slice(0, 8).join("\n"),
    };
  }
  return { message: String(error) };
}

function write(level: Level, event: string, fields: Fields = {}) {
  if (ORDER[level] < ORDER[minLevel]) return;
  const { error, ...rest } = fields;
  const entry = {
    time: new Date().toISOString(),
    level,
    event,
    ...rest,
    ...(error !== undefined ? { error: serializeError(error) } : {}),
  };
  const out =
    level === "error"
      ? console.error
      : level === "warn"
        ? console.warn
        : console.log;
  if (pretty) {
    const { time, level: _l, event: _e, ...data } = entry;
    const extra = Object.keys(data).length ? ` ${JSON.stringify(data)}` : "";
    out(
      `[${time.slice(11, 19)}] ${level.toUpperCase().padEnd(5)} ${event}${extra}`,
    );
  } else {
    out(JSON.stringify(entry));
  }
}

export const logger = {
  debug: (event: string, fields?: Fields) => write("debug", event, fields),
  info: (event: string, fields?: Fields) => write("info", event, fields),
  warn: (event: string, fields?: Fields) => write("warn", event, fields),
  error: (event: string, fields?: Fields) => write("error", event, fields),
};

/** "asha@example.com" -> "a***@example.com", so logs can be correlated without storing addresses. */
export function maskEmail(email: string): string {
  const [name, domain] = email.split("@");
  if (!domain) return "***";
  return `${name.slice(0, 1)}***@${domain}`;
}

/** A short id shown to users and written to the log, to match a report to a log line. */
export function errorRef(): string {
  return Math.random().toString(36).slice(2, 8).toUpperCase();
}
