"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { DEMO_PASSWORD, DEMO_USERS, demoEnabled } from "@/lib/demo.ts";
import { setFlash } from "@/lib/flash.ts";
import { errorRef, logger, maskEmail } from "@/lib/logger.ts";
import { RateLimiter } from "@/lib/rate-limit.ts";
import { getDb, readDb } from "@/lib/server-db.ts";
import { endSession, getCurrentUser, startSession } from "@/lib/session.ts";
import { authenticate, createUser, EmailTakenError } from "@/lib/users.ts";
import {
  type FieldErrors,
  parseLogin,
  parseSignup,
  safeRedirectPath,
} from "@/lib/validation.ts";

export type AuthState = { errors?: FieldErrors; email?: string; name?: string };

// 5 wrong passwords per email per IP, then a 15-minute pause.
const globalForLimiter = globalThis as unknown as {
  ecoLoginLimiter?: RateLimiter;
};
if (!globalForLimiter.ecoLoginLimiter) {
  globalForLimiter.ecoLoginLimiter = new RateLimiter(5, 15 * 60_000);
}
const loginLimiter = globalForLimiter.ecoLoginLimiter;

async function clientIp(): Promise<string> {
  const h = await headers();
  return (
    h.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    h.get("x-real-ip") ||
    "local"
  );
}

function firstName(name: string) {
  return name.split(" ")[0];
}

export async function signupAction(
  _prev: AuthState,
  form: FormData,
): Promise<AuthState> {
  const parsed = parseSignup(form);
  const echo = {
    email: String(form.get("email") ?? ""),
    name: String(form.get("name") ?? ""),
  };
  if (!parsed.ok) return { errors: parsed.errors, ...echo };
  let user: Awaited<ReturnType<typeof createUser>>;
  try {
    user = await createUser(getDb(), parsed.data);
    await startSession(user.id);
  } catch (error) {
    if (error instanceof EmailTakenError) {
      logger.info("auth.signup.duplicate", {
        email: maskEmail(parsed.data.email),
      });
      return { errors: { email: error.message }, ...echo };
    }
    const ref = errorRef();
    logger.error("auth.signup.failed", { ref, error });
    return {
      errors: {
        form: `We couldn't create your account. Please try again. (ref ${ref})`,
      },
      ...echo,
    };
  }
  logger.info("auth.signup", { userId: user.id });
  await setFlash({
    type: "success",
    title: `Welcome to Eco-Ride, ${firstName(user.name)}!`,
    description: "Find a ride or offer your empty seats.",
  });
  redirect(safeRedirectPath(form.get("next")));
}

export async function loginAction(
  _prev: AuthState,
  form: FormData,
): Promise<AuthState> {
  const parsed = parseLogin(form);
  if (!parsed.ok)
    return { errors: parsed.errors, email: String(form.get("email") ?? "") };
  const { email, password } = parsed.data;
  const key = `${await clientIp()}|${email}`;
  const wait = loginLimiter.retryAfter(key);
  if (wait > 0) {
    logger.warn("auth.login.throttled", { email: maskEmail(email) });
    const minutes = Math.ceil(wait / 60_000);
    return {
      errors: {
        form: `Too many attempts. Try again in ${minutes} minute${minutes === 1 ? "" : "s"}.`,
      },
      email,
    };
  }
  let user: Awaited<ReturnType<typeof authenticate>>;
  try {
    user = await authenticate(await readDb(), email, password);
    if (user) await startSession(user.id);
  } catch (error) {
    const ref = errorRef();
    logger.error("auth.login.failed", { ref, error });
    return {
      errors: {
        form: `Sign-in is unavailable right now. Please try again. (ref ${ref})`,
      },
      email,
    };
  }
  if (!user) {
    loginLimiter.hit(key);
    logger.info("auth.login.rejected", { email: maskEmail(email) });
    return {
      errors: {
        form: "That email and password don't match. Check them and try again.",
      },
      email,
    };
  }
  loginLimiter.reset(key);
  logger.info("auth.login", { userId: user.id });
  await setFlash({
    type: "success",
    title: `Welcome back, ${firstName(user.name)}!`,
  });
  redirect(safeRedirectPath(form.get("next")));
}

/** One-click sign-in for the demo accounts listed on the sign-in page. */
export async function demoLoginAction(form: FormData): Promise<void> {
  const email = String(form.get("email") ?? "");
  if (!demoEnabled() || !DEMO_USERS.some((u) => u.email === email)) {
    await setFlash({ type: "error", title: "Demo accounts are turned off." });
    redirect("/login");
  }
  // Same password check as a normal sign-in; readDb waits for first-run demo data.
  const user = await authenticate(await readDb(), email, DEMO_PASSWORD);
  if (!user) {
    logger.warn("auth.demo.missing", { email });
    await setFlash({
      type: "error",
      title: "That demo account isn't available.",
      description: "Run `npm run seed -- --reset` to restore the demo data.",
    });
    redirect("/login");
  }
  await startSession(user.id);
  logger.info("auth.login", { userId: user.id, demo: true });
  await setFlash({
    type: "success",
    title: `Signed in as ${user.name}`,
    description: "This is a demo account. Feel free to explore.",
  });
  redirect(safeRedirectPath(form.get("next")));
}

export async function logoutAction(): Promise<void> {
  const user = await getCurrentUser();
  await endSession();
  if (user) logger.info("auth.logout", { userId: user.id });
  await setFlash({
    type: "info",
    title: "You've signed out.",
    description: "See you on the road!",
  });
  redirect("/");
}
