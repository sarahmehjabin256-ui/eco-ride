"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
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

export type TripFormState = { errors?: FieldErrors };
export type ActionResult = { error?: string; ok?: boolean };

function id(form: FormData, key: string): number {
  const value = Number(form.get(key));
  if (!Number.isInteger(value) || value < 1)
    throw new TripError("Invalid request.");
  return value;
}

/** Turns a broken booking rule into a message; anything else is a real error. */
async function run(fn: () => void): Promise<ActionResult> {
  try {
    fn();
  } catch (error) {
    if (error instanceof TripError) return { error: error.message };
    throw error;
  }
  refresh();
  return { ok: true };
}

export async function createTripAction(
  _prev: TripFormState,
  form: FormData,
): Promise<TripFormState> {
  const user = await requireUser("/trips/new");
  const parsed = parseTrip(form);
  if (!parsed.ok) return { errors: parsed.errors };
  const tripId = createTrip(getDb(), user.id, parsed.data);
  redirect(`/trips/${tripId}`);
}

export async function bookAction(
  _prev: ActionResult,
  form: FormData,
): Promise<ActionResult> {
  const tripId = id(form, "tripId");
  const user = await requireUser(`/trips/${tripId}`);
  return run(() => {
    bookSeats(getDb(), tripId, user.id, Number(form.get("seats")));
  });
}

export async function cancelBookingAction(
  _prev: ActionResult,
  form: FormData,
): Promise<ActionResult> {
  const user = await requireUser();
  return run(() => cancelBooking(getDb(), id(form, "bookingId"), user.id));
}

export async function cancelTripAction(
  _prev: ActionResult,
  form: FormData,
): Promise<ActionResult> {
  const user = await requireUser();
  return run(() => cancelTrip(getDb(), id(form, "tripId"), user.id));
}
