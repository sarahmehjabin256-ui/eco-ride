"use client";

import { useActionState, useRef, useState } from "react";
import type { ActionResult } from "@/app/actions/trips.ts";
import { ConfirmDialog } from "./confirm-dialog.tsx";
import { useActionToast } from "./toaster.tsx";
import { Spinner } from "./ui.tsx";

type Props = {
  action: (prev: ActionResult, form: FormData) => Promise<ActionResult>;
  fields: Record<string, string | number>;
  label: string;
  pendingLabel: string;
  /** Ask first, in a dialog with this title and text. */
  confirm?: { title: string; description: string; confirmLabel: string };
  className?: string;
  icon?: React.ReactNode;
};

/** A one-click form for a server action. Asks first if `confirm` is set, and reports the outcome in a toast. */
export function ActionButton({
  action,
  fields,
  label,
  pendingLabel,
  confirm,
  className,
  icon,
}: Props) {
  const [state, formAction, pending] = useActionState(action, {});
  const [asking, setAsking] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  useActionToast(state);

  return (
    <form ref={formRef} action={formAction} className="inline-flex">
      {Object.entries(fields).map(([name, value]) => (
        <input key={name} type="hidden" name={name} value={value} />
      ))}
      <button
        type={confirm ? "button" : "submit"}
        disabled={pending}
        className={className}
        onClick={confirm ? () => setAsking(true) : undefined}
      >
        {pending ? <Spinner /> : icon}
        {pending ? pendingLabel : label}
      </button>
      {confirm && (
        <ConfirmDialog
          open={asking}
          title={confirm.title}
          description={confirm.description}
          confirmLabel={confirm.confirmLabel}
          destructive
          onCancel={() => setAsking(false)}
          onConfirm={() => {
            setAsking(false);
            formRef.current?.requestSubmit();
          }}
        />
      )}
    </form>
  );
}
