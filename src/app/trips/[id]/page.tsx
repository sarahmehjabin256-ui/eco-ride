import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { cancelBookingAction, cancelTripAction } from "@/app/actions/trips.ts";
import { ActionButton } from "@/components/action-button.tsx";
import { BookingForm } from "@/components/booking-form.tsx";
import { LocalTime } from "@/components/local-time.tsx";
import { TripsMap } from "@/components/trips-map.tsx";
import {
  Badge,
  buttonClass,
  Card,
  Skeleton,
  secondaryButtonClass,
} from "@/components/ui.tsx";
import { formatKm, formatPrice } from "@/lib/format.ts";
import { readDb } from "@/lib/server-db.ts";
import { getCurrentUser } from "@/lib/session.ts";
import { findBooking, getTrip, listPassengers } from "@/lib/trips.ts";

export default function TripPage({ params }: PageProps<"/trips/[id]">) {
  return (
    <Suspense fallback={<Skeleton className="h-[560px]" />}>
      <TripDetails params={params} />
    </Suspense>
  );
}

async function TripDetails({
  params,
}: {
  params: PageProps<"/trips/[id]">["params"];
}) {
  const { id } = await params;
  const tripId = Number(id);
  if (!Number.isInteger(tripId) || tripId < 1) notFound();
  const db = await readDb();
  const trip = getTrip(db, tripId);
  if (!trip) notFound();
  const user = await getCurrentUser();
  const isDriver = user?.id === trip.driverId;
  const booking = user && !isDriver ? findBooking(db, trip.id, user.id) : null;
  const passengers = isDriver ? listPassengers(db, trip.id) : [];
  const departed = new Date(trip.departureAt).getTime() <= Date.now();
  const open = trip.status === "active" && !departed;

  return (
    <div className="grid gap-6 lg:grid-cols-[1.3fr_1fr]">
      <div className="flex flex-col gap-4">
        <Link
          href="/trips"
          className="text-sm text-stone-600 hover:text-stone-900"
        >
          ← All rides
        </Link>
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
            <LocalTime iso={trip.departureAt} />
          </h1>
          {trip.status === "cancelled" ? (
            <Badge tone="red">Cancelled</Badge>
          ) : departed ? (
            <Badge>Departed</Badge>
          ) : trip.seatsLeft === 0 ? (
            <Badge tone="amber">Full</Badge>
          ) : (
            <Badge tone="green">
              {trip.seatsLeft} of {trip.seatsTotal} seats left
            </Badge>
          )}
        </div>
        <TripsMap trips={[trip]} className="h-[380px]" />
        <Card>
          <dl className="grid gap-4 text-sm sm:grid-cols-2">
            <div className="sm:col-span-2">
              <dt className="flex items-center gap-2 font-medium text-stone-500">
                <span className="size-2.5 rounded-full bg-emerald-600" /> Pickup
              </dt>
              <dd className="mt-1 text-stone-900">{trip.origin.label}</dd>
            </div>
            <div className="sm:col-span-2">
              <dt className="flex items-center gap-2 font-medium text-stone-500">
                <span className="size-2.5 rounded-full bg-red-600" /> Drop-off
              </dt>
              <dd className="mt-1 text-stone-900">{trip.destination.label}</dd>
            </div>
            <div>
              <dt className="font-medium text-stone-500">Driver</dt>
              <dd className="mt-1 text-stone-900">{trip.driverName}</dd>
            </div>
            <div>
              <dt className="font-medium text-stone-500">
                Distance (straight line)
              </dt>
              <dd className="mt-1 text-stone-900">
                {formatKm(trip.distanceKm)}
              </dd>
            </div>
            {trip.notes && (
              <div className="sm:col-span-2">
                <dt className="font-medium text-stone-500">Notes</dt>
                <dd className="mt-1 whitespace-pre-line text-stone-900">
                  {trip.notes}
                </dd>
              </div>
            )}
          </dl>
        </Card>
      </div>

      <aside className="flex flex-col gap-4 lg:pt-10">
        <Card className="flex flex-col gap-4">
          <div className="flex items-baseline justify-between">
            <span className="text-3xl font-semibold">
              {formatPrice(trip.priceCents)}
            </span>
            {trip.priceCents > 0 && (
              <span className="text-sm text-stone-500">per seat</span>
            )}
          </div>

          {isDriver ? (
            <>
              <p className="text-sm text-stone-600">This is your ride.</p>
              {trip.status === "active" && !departed && (
                <ActionButton
                  action={cancelTripAction}
                  fields={{ tripId: trip.id }}
                  label="Cancel ride"
                  pendingLabel="Cancelling…"
                  confirmText="Cancel this ride? All riders' bookings will be cancelled."
                  className={`${secondaryButtonClass} text-red-700`}
                />
              )}
            </>
          ) : booking ? (
            <>
              <p className="rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-900">
                You&apos;ve booked {booking.seats} seat
                {booking.seats === 1 ? "" : "s"} on this ride.
              </p>
              {open && (
                <ActionButton
                  action={cancelBookingAction}
                  fields={{ bookingId: booking.id }}
                  label="Cancel my booking"
                  pendingLabel="Cancelling…"
                  confirmText="Cancel your booking?"
                  className={secondaryButtonClass}
                />
              )}
            </>
          ) : !open ? (
            <p className="text-sm text-stone-600">
              {trip.status === "cancelled"
                ? "The driver cancelled this ride."
                : "This ride has left."}
            </p>
          ) : trip.seatsLeft === 0 ? (
            <p className="text-sm text-stone-600">This ride is full.</p>
          ) : user ? (
            <BookingForm tripId={trip.id} seatsLeft={trip.seatsLeft} />
          ) : (
            <Link
              href={`/login?next=/trips/${trip.id}`}
              className={buttonClass}
            >
              Sign in to book
            </Link>
          )}
        </Card>

        {isDriver && (
          <Card>
            <h2 className="mb-3 font-semibold">Riders</h2>
            {passengers.length === 0 ? (
              <p className="text-sm text-stone-600">No bookings yet.</p>
            ) : (
              <ul className="divide-y divide-stone-100 text-sm">
                {passengers.map((p) => (
                  <li key={p.bookingId} className="flex justify-between py-2">
                    <span>{p.name}</span>
                    <span className="text-stone-600">
                      {p.seats} seat{p.seats === 1 ? "" : "s"}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        )}
      </aside>
    </div>
  );
}
