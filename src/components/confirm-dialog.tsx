"use client";

import { TriangleAlert } from "lucide-react";
import { type ReactNode, useEffect, useRef } from "react";
import { buttonClass, secondaryButtonClass } from "./ui.tsx";

type Props = {
  open: boolean;
  title: string;
  description?: ReactNode;
  confirmLabel: string;
  cancelLabel?: string;
  destructive?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
};

/** An accessible modal built on <dialog>: focus is trapped, Esc and the backdrop cancel. */
export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel,
  cancelLabel = "Keep it",
  destructive,
  onConfirm,
  onCancel,
}: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    // biome-ignore lint/a11y/useKeyWithClickEvents: backdrop click is a mouse shortcut; Esc (onCancel) is the keyboard path
    <dialog
      ref={ref}
      onCancel={(e) => {
        e.preventDefault();
        onCancel();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onCancel();
      }}
      className="m-auto w-[calc(100%-2rem)] max-w-md rounded-2xl border border-stone-200 bg-white p-0 shadow-2xl backdrop:bg-stone-900/40 backdrop:backdrop-blur-sm open:animate-dialog-in"
    >
      <div className="flex gap-4 p-6">
        {destructive && (
          <span className="grid size-10 shrink-0 place-items-center rounded-full bg-red-100">
            <TriangleAlert className="size-5 text-red-600" />
          </span>
        )}
        <div>
          <h2 className="text-lg font-semibold text-stone-900">{title}</h2>
          {description && (
            <div className="mt-1 text-sm text-stone-600">{description}</div>
          )}
        </div>
      </div>
      <div className="flex flex-col-reverse gap-2 rounded-b-2xl border-t border-stone-100 bg-stone-50 px-6 py-4 sm:flex-row sm:justify-end">
        <button
          type="button"
          className={secondaryButtonClass}
          onClick={onCancel}
        >
          {cancelLabel}
        </button>
        <button
          type="button"
          className={`${buttonClass} ${destructive ? "bg-red-600 hover:bg-red-700" : ""}`}
          onClick={onConfirm}
        >
          {confirmLabel}
        </button>
      </div>
    </dialog>
  );
}
