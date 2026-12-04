"use client";

import { ChevronDown, LayoutDashboard, LogOut, Plus } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { logoutAction } from "@/app/actions/auth.ts";
import { Avatar, Spinner } from "./ui.tsx";

export function UserMenu({ name, email }: { name: string; email: string }) {
  const [open, setOpen] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent | KeyboardEvent) => {
      if (
        e instanceof KeyboardEvent
          ? e.key === "Escape"
          : !ref.current?.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", close);
    };
  }, [open]);

  const item =
    "flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm text-stone-700 transition hover:bg-stone-100";

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="flex items-center gap-2 rounded-full py-1 pr-2 pl-1 transition hover:bg-stone-100"
      >
        <Avatar name={name} size="sm" />
        <span className="hidden max-w-32 truncate text-sm font-medium text-stone-800 sm:inline">
          {name.split(" ")[0]}
        </span>
        <ChevronDown
          className={`size-4 text-stone-500 transition ${open ? "rotate-180" : ""}`}
        />
      </button>
      {open && (
        <div
          role="menu"
          className="absolute right-0 mt-2 w-60 animate-dialog-in rounded-xl border border-stone-200 bg-white p-1.5 shadow-xl shadow-stone-900/10"
        >
          <div className="border-b border-stone-100 px-3 py-2.5">
            <p className="truncate font-medium text-stone-900">{name}</p>
            <p className="truncate text-xs text-stone-500">{email}</p>
          </div>
          <div className="py-1">
            <Link
              role="menuitem"
              href="/dashboard"
              className={item}
              onClick={() => setOpen(false)}
            >
              <LayoutDashboard className="size-4" /> My rides
            </Link>
            <Link
              role="menuitem"
              href="/trips/new"
              className={item}
              onClick={() => setOpen(false)}
            >
              <Plus className="size-4" /> Offer a ride
            </Link>
          </div>
          <form
            action={logoutAction}
            onSubmit={() => setLeaving(true)}
            className="border-t border-stone-100 pt-1"
          >
            <button
              role="menuitem"
              type="submit"
              className={`${item} text-red-700 hover:bg-red-50`}
              disabled={leaving}
            >
              {leaving ? <Spinner /> : <LogOut className="size-4" />} Sign out
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
