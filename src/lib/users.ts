import { createHash, randomBytes } from "node:crypto";
import type { Db } from "./db.ts";
import { hashPassword, needsRehash, verifyPassword } from "./password.ts";

export type User = { id: number; name: string; email: string };

export const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000;

// Verified against when no account matches, so a login for an unknown email
// takes as long as one with a wrong password and doesn't reveal which emails exist.
let dummyHash: Promise<string> | undefined;

export class EmailTakenError extends Error {
  constructor() {
    super("An account with this email already exists.");
  }
}

export async function createUser(
  db: Db,
  input: { name: string; email: string; password: string },
): Promise<User> {
  const passwordHash = await hashPassword(input.password);
  try {
    const row = db
      .prepare(
        "INSERT INTO users (name, email, password_hash) VALUES (?, ?, ?) RETURNING id, name, email",
      )
      .get(input.name, input.email, passwordHash) as User;
    return { ...row };
  } catch (error) {
    if (String(error).includes("UNIQUE constraint failed: users.email")) {
      throw new EmailTakenError();
    }
    throw error;
  }
}

export async function authenticate(
  db: Db,
  email: string,
  password: string,
): Promise<User | null> {
  const row = db
    .prepare("SELECT id, name, email, password_hash FROM users WHERE email = ?")
    .get(email) as (User & { password_hash: string }) | undefined;
  if (!row) {
    dummyHash ??= hashPassword("not-a-real-password");
    await verifyPassword(password, await dummyHash);
    return null;
  }
  if (!(await verifyPassword(password, row.password_hash))) return null;
  if (needsRehash(row.password_hash)) {
    db.prepare("UPDATE users SET password_hash = ? WHERE id = ?").run(
      await hashPassword(password),
      row.id,
    );
  }
  return { id: row.id, name: row.name, email: row.email };
}

/** Session tokens are stored only as SHA-256 digests, so a database leak can't be replayed as live cookies. */
function digestToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export function createSession(
  db: Db,
  userId: number,
  now: Date = new Date(),
): { token: string; expiresAt: Date } {
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(now.getTime() + SESSION_TTL_MS);
  db.prepare(
    "INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)",
  ).run(digestToken(token), userId, expiresAt.toISOString());
  return { token, expiresAt };
}

export function getUserBySessionToken(
  db: Db,
  token: string,
  now: Date = new Date(),
): User | null {
  const row = db
    .prepare(
      `SELECT u.id, u.name, u.email FROM sessions s
       JOIN users u ON u.id = s.user_id
       WHERE s.token_hash = ? AND s.expires_at > ?`,
    )
    .get(digestToken(token), now.toISOString()) as User | undefined;
  return row ? { ...row } : null;
}

export function deleteSession(db: Db, token: string): void {
  db.prepare("DELETE FROM sessions WHERE token_hash = ?").run(
    digestToken(token),
  );
}

export function deleteExpiredSessions(db: Db, now: Date = new Date()): void {
  db.prepare("DELETE FROM sessions WHERE expires_at <= ?").run(
    now.toISOString(),
  );
}
