import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getDb, readDb } from "./server-db.ts";
import {
  createSession,
  deleteExpiredSessions,
  deleteSession,
  getUserBySessionToken,
  type User,
} from "./users.ts";

const COOKIE_NAME = "eco_ride_session";

/** The signed-in user, or null. Reads the request cookie, so render it behind <Suspense>. */
export async function getCurrentUser(): Promise<User | null> {
  const token = (await cookies()).get(COOKIE_NAME)?.value;
  if (!token) return null;
  return getUserBySessionToken(await readDb(), token);
}

/** The signed-in user; sends everyone else to the login page. */
export async function requireUser(returnTo?: string): Promise<User> {
  const user = await getCurrentUser();
  if (!user) {
    redirect(
      returnTo ? `/login?next=${encodeURIComponent(returnTo)}` : "/login",
    );
  }
  return user;
}

export async function startSession(userId: number): Promise<void> {
  const db = getDb();
  deleteExpiredSessions(db);
  const { token, expiresAt } = createSession(db, userId);
  (await cookies()).set(COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires: expiresAt,
  });
}

export async function endSession(): Promise<void> {
  const store = await cookies();
  const token = store.get(COOKIE_NAME)?.value;
  if (token) deleteSession(getDb(), token);
  store.delete(COOKIE_NAME);
}
