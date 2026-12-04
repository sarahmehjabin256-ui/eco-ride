"use client";

import Link from "next/link";
import { useActionState, useRef } from "react";
import {
  type AuthState,
  loginAction,
  signupAction,
} from "@/app/actions/auth.ts";
import { buttonClass, Field, inputClass, secondaryButtonClass } from "./ui.tsx";

export function LoginForm({
  next,
  demo,
}: {
  next: string;
  /** Demo login to offer, when demo accounts are on. */
  demo?: { email: string; password: string };
}) {
  const [state, action, pending] = useActionState<AuthState, FormData>(
    loginAction,
    {},
  );
  const formRef = useRef<HTMLFormElement>(null);

  // Fills the demo ID into the fields, so it's visible, then signs in.
  function signInWithDemo() {
    const form = formRef.current;
    if (!form || !demo) return;
    const field = (name: string) =>
      form.elements.namedItem(name) as HTMLInputElement;
    field("email").value = demo.email;
    field("password").value = demo.password;
    form.requestSubmit();
  }

  return (
    <form ref={formRef} action={action} className="flex flex-col gap-4">
      <input type="hidden" name="next" value={next} />
      <Field label="Email">
        <input
          name="email"
          type="email"
          autoComplete="email"
          required
          defaultValue={state.email}
          className={inputClass}
        />
      </Field>
      <Field label="Password">
        <input
          name="password"
          type="password"
          autoComplete="current-password"
          required
          className={inputClass}
        />
      </Field>
      {state.errors?.form && (
        <p
          role="alert"
          className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800"
        >
          {state.errors.form}
        </p>
      )}
      <button type="submit" className={buttonClass} disabled={pending}>
        {pending ? "Signing in…" : "Sign in"}
      </button>
      {demo && (
        <>
          <div className="flex items-center gap-3 text-xs uppercase tracking-wide text-stone-400">
            <span className="h-px flex-1 bg-stone-200" />
            or
            <span className="h-px flex-1 bg-stone-200" />
          </div>
          <button
            type="button"
            onClick={signInWithDemo}
            disabled={pending}
            className={secondaryButtonClass}
          >
            Sign in with demo ID
          </button>
          <p className="-mt-2 text-center text-xs text-stone-500">
            {demo.email} · {demo.password}
          </p>
        </>
      )}
      <p className="text-center text-sm text-stone-600">
        New to Eco-Ride?{" "}
        <Link
          href={`/signup?next=${encodeURIComponent(next)}`}
          className="font-medium text-emerald-800 hover:underline"
        >
          Create an account
        </Link>
      </p>
    </form>
  );
}

export function SignupForm({ next }: { next: string }) {
  const [state, action, pending] = useActionState<AuthState, FormData>(
    signupAction,
    {},
  );
  const errors = state.errors ?? {};
  return (
    <form action={action} className="flex flex-col gap-4">
      <input type="hidden" name="next" value={next} />
      <Field label="Full name" error={errors.name}>
        <input
          name="name"
          autoComplete="name"
          required
          minLength={2}
          maxLength={60}
          defaultValue={state.name}
          className={inputClass}
        />
      </Field>
      <Field label="Email" error={errors.email}>
        <input
          name="email"
          type="email"
          autoComplete="email"
          required
          defaultValue={state.email}
          className={inputClass}
        />
      </Field>
      <Field
        label="Password"
        error={errors.password}
        hint="At least 8 characters, with a letter and a number."
      >
        <input
          name="password"
          type="password"
          autoComplete="new-password"
          required
          minLength={8}
          maxLength={128}
          className={inputClass}
        />
      </Field>
      <Field label="Confirm password" error={errors.confirm}>
        <input
          name="confirm"
          type="password"
          autoComplete="new-password"
          required
          className={inputClass}
        />
      </Field>
      <button type="submit" className={buttonClass} disabled={pending}>
        {pending ? "Creating account…" : "Create account"}
      </button>
      <p className="text-center text-sm text-stone-600">
        Already have an account?{" "}
        <Link
          href={`/login?next=${encodeURIComponent(next)}`}
          className="font-medium text-emerald-800 hover:underline"
        >
          Sign in
        </Link>
      </p>
    </form>
  );
}
