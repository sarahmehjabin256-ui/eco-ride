"use client";

import { ArrowRight, Sparkles } from "lucide-react";
import Link from "next/link";
import { useActionState, useRef, useState } from "react";
import {
  type AuthState,
  loginAction,
  signupAction,
} from "@/app/actions/auth.ts";
import { PasswordInput, PasswordStrength } from "./password-input.tsx";
import {
  buttonClass,
  ErrorNote,
  Field,
  inputClass,
  Spinner,
  secondaryButtonClass,
} from "./ui.tsx";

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
  const [usingDemo, setUsingDemo] = useState(false);

  // Fills the demo ID into the fields, so it's visible, then signs in.
  function signInWithDemo() {
    const form = formRef.current;
    if (!form || !demo) return;
    const field = (name: string) =>
      form.elements.namedItem(name) as HTMLInputElement;
    field("email").value = demo.email;
    field("password").value = demo.password;
    setUsingDemo(true);
    form.requestSubmit();
  }

  return (
    <form
      ref={formRef}
      action={action}
      onSubmit={(e) => {
        // A click on "Sign in" has a submitter; the demo button submits without one.
        if ((e.nativeEvent as SubmitEvent).submitter) setUsingDemo(false);
      }}
      className="flex flex-col gap-4"
    >
      <input type="hidden" name="next" value={next} />
      <Field label="Email" htmlFor="login-email">
        <input
          id="login-email"
          name="email"
          type="email"
          autoComplete="email"
          required
          defaultValue={state.email}
          className={inputClass}
          placeholder="you@example.com"
          aria-invalid={Boolean(state.errors?.form)}
        />
      </Field>
      <Field label="Password" htmlFor="login-password">
        <PasswordInput
          id="login-password"
          name="password"
          autoComplete="current-password"
          required
          placeholder="Your password"
          aria-invalid={Boolean(state.errors?.form)}
        />
      </Field>
      {state.errors?.form && <ErrorNote>{state.errors.form}</ErrorNote>}
      <button type="submit" className={buttonClass} disabled={pending}>
        {pending && !usingDemo ? <Spinner /> : null}
        {pending && !usingDemo ? "Signing in…" : "Sign in"}
      </button>
      {demo && (
        <>
          <div className="flex items-center gap-3 text-xs tracking-wide text-stone-400 uppercase">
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
            {pending && usingDemo ? (
              <Spinner />
            ) : (
              <Sparkles className="size-4 text-emerald-600" />
            )}
            {pending && usingDemo ? "Signing in…" : "Sign in with demo ID"}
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
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const errors = state.errors ?? {};
  const mismatch = confirm.length > 0 && confirm !== password;

  return (
    <form action={action} className="flex flex-col gap-4">
      <input type="hidden" name="next" value={next} />
      <Field label="Full name" error={errors.name} htmlFor="signup-name">
        <input
          id="signup-name"
          name="name"
          autoComplete="name"
          required
          minLength={2}
          maxLength={60}
          defaultValue={state.name}
          placeholder="Asha Verma"
          className={inputClass}
          aria-invalid={Boolean(errors.name)}
        />
      </Field>
      <Field label="Email" error={errors.email} htmlFor="signup-email">
        <input
          id="signup-email"
          name="email"
          type="email"
          autoComplete="email"
          required
          defaultValue={state.email}
          placeholder="you@example.com"
          className={inputClass}
          aria-invalid={Boolean(errors.email)}
        />
      </Field>
      <Field
        label="Password"
        error={errors.password}
        hint={<PasswordStrength password={password} />}
        htmlFor="signup-password"
      >
        <PasswordInput
          id="signup-password"
          name="password"
          autoComplete="new-password"
          required
          minLength={8}
          maxLength={128}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          aria-invalid={Boolean(errors.password)}
        />
      </Field>
      <Field
        label="Confirm password"
        error={
          errors.confirm ??
          (mismatch ? "Passwords don't match yet." : undefined)
        }
        htmlFor="signup-confirm"
      >
        <PasswordInput
          id="signup-confirm"
          name="confirm"
          autoComplete="new-password"
          required
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
          aria-invalid={Boolean(errors.confirm) || mismatch}
        />
      </Field>
      {errors.form && <ErrorNote>{errors.form}</ErrorNote>}
      <button type="submit" className={buttonClass} disabled={pending}>
        {pending ? <Spinner /> : null}
        {pending ? "Creating your account…" : "Create account"}
        {!pending && <ArrowRight className="size-4" />}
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
