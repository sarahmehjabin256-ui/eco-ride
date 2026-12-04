import Link from "next/link";
import { getCurrentUser } from "@/lib/session.ts";
import { UserMenu } from "./user-menu.tsx";

export async function UserNav() {
  const user = await getCurrentUser();
  if (!user) {
    return (
      <div className="flex items-center gap-1.5">
        <Link
          href="/login"
          className="rounded-lg px-3 py-1.5 text-stone-700 transition hover:bg-stone-100"
        >
          Sign in
        </Link>
        <Link
          href="/signup"
          className="rounded-lg bg-emerald-700 px-3 py-1.5 font-medium text-white shadow-sm transition hover:bg-emerald-800"
        >
          Sign up
        </Link>
      </div>
    );
  }
  return <UserMenu name={user.name} email={user.email} />;
}
