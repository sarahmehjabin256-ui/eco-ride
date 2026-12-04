"use client";

import { useActionState } from "react";
import type { ActionResult } from "@/app/actions/trips.ts";

type Props = {
  action: (prev: ActionResult, form: FormData) => Promise<ActionResult>;
  fields: Record<string, string | number>;
  label: string;
  pendingLabel: string;
  confirmText?: string;
  className?: string;
};

/** A one-click form for a server action, showing its error if it refuses. */
export function ActionButton({
  action,
  fields,
  label,
  pendingLabel,
  confirmText,
  className,
}: Props) {
  const [state, formAction, pending] = useActionState(action, {});
  return (
    <form
      action={formAction}
      onSubmit={(e) => {
        if (confirmText && !window.confirm(confirmText)) e.preventDefault();
      }}
      className="inline-flex flex-col items-start gap-1"
    >
      {Object.entries(fields).map(([name, value]) => (
        <input key={name} type="hidden" name={name} value={value} />
      ))}
      <button type="submit" disabled={pending} className={className}>
        {pending ? pendingLabel : label}
      </button>
      {state.error && (
        <span role="alert" className="text-sm text-red-700">
          {state.error}
        </span>
      )}
    </form>
  );
}
