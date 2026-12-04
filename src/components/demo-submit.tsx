"use client";

import { ArrowRight } from "lucide-react";
import type { ReactNode } from "react";
import { useFormStatus } from "react-dom";
import { Spinner } from "./ui.tsx";

export function DemoSubmit({ children }: { children: ReactNode }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="group flex w-full items-center gap-3 rounded-xl border border-emerald-200 bg-white px-3 py-2.5 text-left shadow-xs transition hover:border-emerald-400 hover:shadow-md disabled:opacity-70"
    >
      {children}
      <span className="flex shrink-0 items-center gap-1 text-sm font-medium text-emerald-800">
        {pending ? (
          <Spinner />
        ) : (
          <ArrowRight className="size-4 transition group-hover:translate-x-0.5" />
        )}
      </span>
    </button>
  );
}
