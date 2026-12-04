"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { setFlash } from "@/lib/flash.ts";
import { errorRef, logger } from "@/lib/logger.ts";
import { getDb } from "@/lib/server-db.ts";
import { requireUser } from "@/lib/session.ts";
import {
  bookSeats,
  cancelBooking,
  cancelTrip,
  createTrip,
  TripError,
} from "@/lib/trips.ts";
import { type FieldErrors, parseTrip } from "@/lib/validation.ts";
import { type ActionResult, guard } from "./result.ts";

export type { ActionResult } from "./result.ts";
export type TripFormState = { errors?: FieldErrors; at?: number };

function id(form: FormData, key: string): number {
  const value = Number(form.get(key));
  if (!Number.isInteger(value) || value < 1)
    throw new TripError("That request wasn't valid.");
  return value;
}

export async function createTripAction(
  _prev: TripFormState,
  form: FormData,
): Promise<TripFormState> {
  const user = await requireUser("/trips/new");
  const parsed = parseTrip(form);
  if (!parsed.ok) return { errors: parsed.errors, at: Date.now() };
  let tripId: number;
  try {
    tripId = createTrip(getDb(), user.id, parsed.data);
  } catch (error) {
    const ref = errorRef();
    logger.error("trip.create.failed", { userId: user.id, ref, error });
    return {
      errors: {
        form: `We couldn't publish your ride. Please try again. (ref ${ref})`,
      },
      at: Date.now(),
    };
  }
  logger.info("trip.created", {
    userId: user.id,
    tripId,
    seats: parsed.data.seats,
  });
  await setFlash({
    type: "success",
    title: "Your ride is live!",
    description:
      "Riders can now find and book it. Share the link to fill seats faster.",
  });
  redirect(`/trips/${tripId}`);
}

export async function bookAction(
  _prev: ActionResult,
  form: FormData,
): Promise<ActionResult> {
  const tripId = Number(form.get("tripId"));
  const user = await requireUser(`/trips/${tripId}`);
  const seats = Number(form.get("seats"));
  return guard(
    "booking.create",
    { userId: user.id, tripId, seats },
    async () => {
      const bookingId = bookSeats(getDb(), id(form, "tripId"), user.id, seats);
      logger.info("booking.created", {
        userId: user.id,
        tripId,
        bookingId,
        seats,
      });
      // The view changes (the button unmounts), so announce it with a flash toast.
      await setFlash({
        type: "success",
        title: `Booked ${seats} seat${seats === 1 ? "" : "s"}. Have a great ride!`,
      });
      refresh();
      return { ok: true };
    },
  );
}

export async function cancelBookingAction(
  _prev: ActionResult,
  form: FormData,
): Promise<ActionResult> {
  const user = await requireUser();
  return guard("booking.cancel", { userId: user.id }, async () => {
    const bookingId = id(form, "bookingId");
    cancelBooking(getDb(), bookingId, user.id);
    logger.info("booking.cancelled", { userId: user.id, bookingId });
    // The view changes (the button unmounts), so announce it with a flash toast.
    await setFlash({
      type: "success",
      title: "Your booking was cancelled and the seat released.",
    });
    refresh();
    return { ok: true };
  });
}

export async function cancelTripAction(
  _prev: ActionResult,
  form: FormData,
): Promise<ActionResult> {
  const user = await requireUser();
  return guard("trip.cancel", { userId: user.id }, async () => {
    const tripId = id(form, "tripId");
    cancelTrip(getDb(), tripId, user.id);
    logger.info("trip.cancelled", { userId: user.id, tripId });
    // The view changes (the button unmounts), so announce it with a flash toast.
    await setFlash({
      type: "success",
      title: "Ride cancelled. Riders' bookings were cancelled too.",
    });
    refresh();
    return { ok: true };
  });
}
