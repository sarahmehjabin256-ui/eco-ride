import { demoLoginAction } from "@/app/actions/auth.ts";
import { DEMO_PASSWORD, DEMO_USERS, demoEnabled } from "@/lib/demo.ts";

/** Demo accounts for people trying the project: one click signs in. */
export function DemoAccounts({ next }: { next: string }) {
  if (!demoEnabled()) return null;
  return (
    <section className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-5">
      <h2 className="font-semibold text-emerald-950">Try a demo account</h2>
      <p className="mt-1 text-sm text-emerald-900/80">
        Pick one to sign in instantly, or type an email below with password{" "}
        <code className="rounded bg-white px-1.5 py-0.5 font-mono text-emerald-900">
          {DEMO_PASSWORD}
        </code>
      </p>
      <ul className="mt-4 flex flex-col gap-2">
        {DEMO_USERS.map((u) => (
          <li key={u.email}>
            <form action={demoLoginAction}>
              <input type="hidden" name="email" value={u.email} />
              <input type="hidden" name="next" value={next} />
              <button
                type="submit"
                className="flex w-full items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-white px-4 py-2.5 text-left shadow-sm transition hover:border-emerald-400 hover:shadow"
              >
                <span className="min-w-0">
                  <span className="block font-medium text-stone-900">
                    {u.name}
                  </span>
                  <span className="block truncate text-xs text-stone-500">
                    {u.email} · {u.role}
                  </span>
                </span>
                <span className="shrink-0 text-sm font-medium text-emerald-800">
                  Sign in →
                </span>
              </button>
            </form>
          </li>
        ))}
      </ul>
    </section>
  );
}
