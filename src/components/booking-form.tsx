"use client";

import { useActionState } from "react";
import { type ActionResult, bookAction } from "@/app/actions/trips.ts";
import { buttonClass, inputClass } from "./ui.tsx";

export function BookingForm({
  tripId,
  seatsLeft,
}: {
  tripId: number;
  seatsLeft: number;
}) {
  const [state, formAction, pending] = useActionState<ActionResult, FormData>(
    bookAction,
    {},
  );
  return (
    <form action={formAction} className="flex flex-col gap-3">
      <input type="hidden" name="tripId" value={tripId} />
      <label className="flex items-center justify-between gap-3 text-sm font-medium text-stone-700">
        Seats
        <select name="seats" className={`${inputClass} w-24`} defaultValue={1}>
          {Array.from({ length: seatsLeft }, (_, i) => i + 1).map((n) => (
            <option key={n} value={n}>
              {n}
            </option>
          ))}
        </select>
      </label>
      <button type="submit" className={buttonClass} disabled={pending}>
        {pending ? "Booking…" : "Book seat"}
      </button>
      {state.error && (
        <p role="alert" className="text-sm text-red-700">
          {state.error}
        </p>
      )}
    </form>
  );
}
