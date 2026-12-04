import Link from "next/link";
import { logoutAction } from "@/app/actions/auth.ts";
import { getCurrentUser } from "@/lib/session.ts";

export async function UserNav() {
  const user = await getCurrentUser();
  if (!user) {
    return (
      <div className="flex items-center gap-2">
        <Link
          href="/login"
          className="rounded-lg px-3 py-1.5 text-stone-700 hover:bg-stone-100"
        >
          Sign in
        </Link>
        <Link
          href="/signup"
          className="rounded-lg bg-emerald-700 px-3 py-1.5 font-medium text-white hover:bg-emerald-800"
        >
          Sign up
        </Link>
      </div>
    );
  }
  return (
    <div className="flex items-center gap-1 sm:gap-2">
      <Link
        href="/dashboard"
        className="rounded-lg px-3 py-1.5 text-stone-700 hover:bg-stone-100"
      >
        My rides
      </Link>
      <span className="hidden text-stone-400 sm:inline" aria-hidden>
        |
      </span>
      <span className="hidden max-w-32 truncate text-stone-600 sm:inline">
        {user.name}
      </span>
      <form action={logoutAction}>
        <button
          type="submit"
          className="rounded-lg px-3 py-1.5 text-stone-700 hover:bg-stone-100"
        >
          Sign out
        </button>
      </form>
    </div>
  );
}
