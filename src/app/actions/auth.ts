"use server";

import { redirect } from "next/navigation";
import { DEMO_PASSWORD, DEMO_USERS, demoEnabled } from "@/lib/demo.ts";
import { getDb, readDb } from "@/lib/server-db.ts";
import { endSession, startSession } from "@/lib/session.ts";
import { authenticate, createUser, EmailTakenError } from "@/lib/users.ts";
import {
  type FieldErrors,
  parseLogin,
  parseSignup,
  safeRedirectPath,
} from "@/lib/validation.ts";

export type AuthState = { errors?: FieldErrors; email?: string; name?: string };

export async function signupAction(
  _prev: AuthState,
  form: FormData,
): Promise<AuthState> {
  const parsed = parseSignup(form);
  if (!parsed.ok) {
    return {
      errors: parsed.errors,
      email: String(form.get("email") ?? ""),
      name: String(form.get("name") ?? ""),
    };
  }
  try {
    const user = await createUser(getDb(), parsed.data);
    await startSession(user.id);
  } catch (error) {
    if (error instanceof EmailTakenError) {
      return {
        errors: { email: error.message },
        email: parsed.data.email,
        name: parsed.data.name,
      };
    }
    throw error;
  }
  redirect(safeRedirectPath(form.get("next")));
}

export async function loginAction(
  _prev: AuthState,
  form: FormData,
): Promise<AuthState> {
  const parsed = parseLogin(form);
  if (!parsed.ok)
    return { errors: parsed.errors, email: String(form.get("email") ?? "") };
  const user = await authenticate(
    getDb(),
    parsed.data.email,
    parsed.data.password,
  );
  if (!user) {
    return {
      errors: { form: "Wrong email or password." },
      email: parsed.data.email,
    };
  }
  await startSession(user.id);
  redirect(safeRedirectPath(form.get("next")));
}

export async function logoutAction(): Promise<void> {
  await endSession();
  redirect("/");
}

/** One-click sign-in for the demo accounts listed on the sign-in page. */
export async function demoLoginAction(form: FormData): Promise<void> {
  const email = String(form.get("email") ?? "");
  if (!demoEnabled() || !DEMO_USERS.some((u) => u.email === email)) {
    redirect("/login");
  }
  // Same password check as a normal sign-in; readDb waits for first-run demo data.
  const user = await authenticate(await readDb(), email, DEMO_PASSWORD);
  if (!user) redirect("/login");
  await startSession(user.id);
  redirect(safeRedirectPath(form.get("next")));
}
