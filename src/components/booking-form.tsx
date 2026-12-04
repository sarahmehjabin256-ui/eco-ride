"use client";

import { Minus, Plus, Ticket } from "lucide-react";
import { useActionState, useState } from "react";
import { type ActionResult, bookAction } from "@/app/actions/trips.ts";
import { formatPrice } from "@/lib/format.ts";
import { useActionToast } from "./toaster.tsx";
import { buttonClass, ErrorNote, Spinner } from "./ui.tsx";

export function BookingForm({
  tripId,
  seatsLeft,
  priceCents,
}: {
  tripId: number;
  seatsLeft: number;
  priceCents: number;
}) {
  const [state, formAction, pending] = useActionState<ActionResult, FormData>(
    bookAction,
    {},
  );
  const [seats, setSeats] = useState(1);
  useActionToast(state);
  const stepper =
    "grid size-9 place-items-center rounded-lg border border-stone-300 bg-white text-stone-700 transition hover:bg-stone-50 disabled:opacity-40";

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <input type="hidden" name="tripId" value={tripId} />
      <input type="hidden" name="seats" value={seats} />
      <div className="flex items-center justify-between">
        <span className="text-sm font-medium text-stone-700">Seats</span>
        <div className="flex items-center gap-3">
          <button
            type="button"
            className={stepper}
            onClick={() => setSeats((s) => s - 1)}
            disabled={seats <= 1}
            aria-label="One seat fewer"
          >
            <Minus className="size-4" />
          </button>
          <span
            className="w-6 text-center text-lg font-semibold tabular-nums"
            aria-live="polite"
          >
            {seats}
          </span>
          <button
            type="button"
            className={stepper}
            onClick={() => setSeats((s) => s + 1)}
            disabled={seats >= seatsLeft}
            aria-label="One seat more"
          >
            <Plus className="size-4" />
          </button>
        </div>
      </div>
      {priceCents > 0 && (
        <div className="flex items-center justify-between rounded-xl bg-stone-50 px-3.5 py-2.5 text-sm">
          <span className="text-stone-600">
            {formatPrice(priceCents)} × {seats}
          </span>
          <span className="font-semibold text-stone-900">
            {formatPrice(priceCents * seats)}
          </span>
        </div>
      )}
      <button type="submit" className={buttonClass} disabled={pending}>
        {pending ? <Spinner /> : <Ticket className="size-4" />}
        {pending ? "Booking…" : `Book ${seats} seat${seats === 1 ? "" : "s"}`}
      </button>
      {state.error && <ErrorNote>{state.error}</ErrorNote>}
      <p className="text-center text-xs text-stone-500">
        Pay the driver directly. You can cancel any time before departure.
      </p>
    </form>
  );
}
