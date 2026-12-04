import { Sparkles } from "lucide-react";
import { demoLoginAction } from "@/app/actions/auth.ts";
import { DEMO_PASSWORD, DEMO_USERS, demoEnabled } from "@/lib/demo.ts";
import { DemoSubmit } from "./demo-submit.tsx";
import { Avatar } from "./ui.tsx";

/** Demo accounts for people trying the project: one click signs in. */
export function DemoAccounts({ next }: { next: string }) {
  if (!demoEnabled()) return null;
  return (
    <section className="rounded-2xl border border-emerald-200 bg-gradient-to-b from-emerald-50 to-white p-5">
      <h2 className="flex items-center gap-2 font-semibold text-emerald-950">
        <Sparkles className="size-4 text-emerald-600" /> Try a demo account
      </h2>
      <p className="mt-1 text-sm text-emerald-900/80">
        One click signs you in. Or type any of these emails with password{" "}
        <code className="rounded-md bg-white px-1.5 py-0.5 font-mono text-emerald-900 ring-1 ring-emerald-200">
          {DEMO_PASSWORD}
        </code>
      </p>
      <ul className="mt-4 flex flex-col gap-2">
        {DEMO_USERS.map((u) => (
          <li key={u.email}>
            <form action={demoLoginAction}>
              <input type="hidden" name="email" value={u.email} />
              <input type="hidden" name="next" value={next} />
              <DemoSubmit>
                <Avatar name={u.name} />
                <span className="min-w-0 flex-1">
                  <span className="block font-medium text-stone-900">
                    {u.name}
                  </span>
                  <span className="block truncate text-xs text-stone-500">
                    {u.role} · {u.email}
                  </span>
                </span>
              </DemoSubmit>
            </form>
          </li>
        ))}
      </ul>
    </section>
  );
}
