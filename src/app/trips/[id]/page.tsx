import {
  ArrowLeft,
  CalendarClock,
  CircleCheck,
  Leaf,
  LogIn,
  Route,
  StickyNote,
  Users,
  XCircle,
} from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { cancelBookingAction, cancelTripAction } from "@/app/actions/trips.ts";
import { ActionButton } from "@/components/action-button.tsx";
import { BookingForm } from "@/components/booking-form.tsx";
import { LocalTime, RelativeTime } from "@/components/local-time.tsx";
import { ShareButton } from "@/components/share-button.tsx";
import { TripStatus } from "@/components/trip-card.tsx";
import { TripsMap } from "@/components/trips-map.tsx";
import {
  Avatar,
  buttonClass,
  Card,
  dangerButtonClass,
  Skeleton,
} from "@/components/ui.tsx";
import { formatKm, formatPrice } from "@/lib/format.ts";
import { readDb } from "@/lib/server-db.ts";
import { getCurrentUser } from "@/lib/session.ts";
import {
  CO2_KG_PER_SHARED_KM,
  findBooking,
  getTrip,
  listPassengers,
} from "@/lib/trips.ts";

export default function TripPage({ params }: PageProps<"/trips/[id]">) {
  return (
    <Suspense
      fallback={
        <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
          <Skeleton className="h-[560px]" />
          <Skeleton className="h-72" />
        </div>
      }
    >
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
  const booked = trip.seatsTotal - trip.seatsLeft;

  return (
    <div className="flex flex-col gap-6">
      <Link
        href="/trips"
        className="flex w-fit items-center gap-1.5 text-sm text-stone-600 transition hover:text-stone-900"
      >
        <ArrowLeft className="size-4" /> All rides
      </Link>

      <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <div className="flex flex-col gap-5">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
              <LocalTime iso={trip.departureAt} />
            </h1>
            <TripStatus trip={trip} />
          </div>
          <TripsMap trips={[trip]} className="h-[380px]" />
          <Card>
            <ol className="relative ml-2 flex flex-col gap-5 border-l-2 border-dashed border-stone-200 pl-6">
              <li className="relative">
                <span className="absolute top-1 -left-[33px] size-4 rounded-full border-[3px] border-white bg-emerald-600 ring-1 ring-emerald-600" />
                <p className="text-xs font-medium tracking-wide text-stone-500 uppercase">
                  Pickup
                </p>
                <p className="mt-0.5 text-stone-900">{trip.origin.label}</p>
              </li>
              <li className="relative">
                <span className="absolute top-1 -left-[33px] size-4 rounded-full border-[3px] border-white bg-red-600 ring-1 ring-red-600" />
                <p className="text-xs font-medium tracking-wide text-stone-500 uppercase">
                  Drop-off
                </p>
                <p className="mt-0.5 text-stone-900">
                  {trip.destination.label}
                </p>
              </li>
            </ol>
            <dl className="mt-6 grid grid-cols-2 gap-4 border-t border-stone-100 pt-5 text-sm sm:grid-cols-4">
              <Stat
                icon={<CalendarClock className="size-4" />}
                label="Leaves"
                value={<RelativeTime iso={trip.departureAt} />}
              />
              <Stat
                icon={<Route className="size-4" />}
                label="Distance"
                value={formatKm(trip.distanceKm)}
              />
              <Stat
                icon={<Users className="size-4" />}
                label="Seats"
                value={`${booked}/${trip.seatsTotal} booked`}
              />
              <Stat
                icon={<Leaf className="size-4" />}
                label="CO₂ saved / rider"
                value={`${(trip.distanceKm * CO2_KG_PER_SHARED_KM).toFixed(1)} kg`}
              />
            </dl>
            {trip.notes && (
              <div className="mt-5 flex gap-3 rounded-xl bg-amber-50/70 p-4 text-sm">
                <StickyNote className="mt-0.5 size-4 shrink-0 text-amber-600" />
                <p className="whitespace-pre-line text-stone-800">
                  {trip.notes}
                </p>
              </div>
            )}
          </Card>
        </div>

        <aside className="flex flex-col gap-4 lg:sticky lg:top-24 lg:self-start">
          <Card className="flex flex-col gap-5 p-6">
            <div className="flex items-center gap-3">
              <Avatar name={trip.driverName} size="lg" />
              <div>
                <p className="text-xs text-stone-500">
                  {isDriver ? "You're driving" : "Your driver"}
                </p>
                <p className="font-semibold text-stone-900">
                  {trip.driverName}
                </p>
              </div>
            </div>
            <div className="flex items-baseline justify-between border-t border-stone-100 pt-4">
              <span className="text-3xl font-semibold tracking-tight">
                {formatPrice(trip.priceCents)}
              </span>
              {trip.priceCents > 0 && (
                <span className="text-sm text-stone-500">per seat</span>
              )}
            </div>

            {isDriver ? (
              open ? (
                <div className="flex flex-col gap-3">
                  <p className="flex items-center gap-2 rounded-xl bg-emerald-50 px-3.5 py-2.5 text-sm text-emerald-900">
                    <CircleCheck className="size-4" /> Your ride is live. Share
                    it to fill seats.
                  </p>
                  <ActionButton
                    action={cancelTripAction}
                    fields={{ tripId: trip.id }}
                    label="Cancel ride"
                    pendingLabel="Cancelling…"
                    icon={<XCircle className="size-4" />}
                    className={`${dangerButtonClass} w-full`}
                    confirm={{
                      title: "Cancel this ride?",
                      description:
                        booked > 0
                          ? `${booked} booked seat${booked === 1 ? "" : "s"} will be cancelled. This can't be undone.`
                          : "Riders won't be able to find or book it any more. This can't be undone.",
                      confirmLabel: "Cancel ride",
                    }}
                  />
                </div>
              ) : (
                <ClosedNote cancelled={trip.status === "cancelled"} />
              )
            ) : booking ? (
              <div className="flex flex-col gap-3">
                <p className="flex items-center gap-2 rounded-xl bg-emerald-50 px-3.5 py-2.5 text-sm text-emerald-900">
                  <CircleCheck className="size-4" />
                  You&apos;ve booked {booking.seats} seat
                  {booking.seats === 1 ? "" : "s"}
                  {trip.priceCents > 0 &&
                    ` · ${formatPrice(trip.priceCents * booking.seats)} total`}
                </p>
                {open && (
                  <ActionButton
                    action={cancelBookingAction}
                    fields={{ bookingId: booking.id }}
                    label="Cancel my booking"
                    pendingLabel="Cancelling…"
                    className={`${dangerButtonClass} w-full`}
                    confirm={{
                      title: "Cancel your booking?",
                      description:
                        "Your seat goes back to other riders. You can book again while seats remain.",
                      confirmLabel: "Cancel booking",
                    }}
                  />
                )}
              </div>
            ) : !open ? (
              <ClosedNote cancelled={trip.status === "cancelled"} />
            ) : trip.seatsLeft === 0 ? (
              <p className="rounded-xl bg-amber-50 px-3.5 py-2.5 text-sm text-amber-900">
                This ride is full. Check back later: seats open up if someone
                cancels.
              </p>
            ) : user ? (
              <BookingForm
                tripId={trip.id}
                seatsLeft={trip.seatsLeft}
                priceCents={trip.priceCents}
              />
            ) : (
              <Link
                href={`/login?next=/trips/${trip.id}`}
                className={buttonClass}
              >
                <LogIn className="size-4" /> Sign in to book
              </Link>
            )}
            <ShareButton
              title={`Ride to ${trip.destination.label.split(",")[0]}`}
            />
          </Card>

          {isDriver && (
            <Card>
              <h2 className="mb-3 flex items-center gap-2 font-semibold">
                <Users className="size-4 text-stone-500" /> Riders
              </h2>
              {passengers.length === 0 ? (
                <p className="text-sm text-stone-600">
                  No bookings yet. Riders will appear here.
                </p>
              ) : (
                <ul className="divide-y divide-stone-100 text-sm">
                  {passengers.map((p) => (
                    <li
                      key={p.bookingId}
                      className="flex items-center gap-3 py-2.5"
                    >
                      <Avatar name={p.name} size="sm" />
                      <span className="flex-1">{p.name}</span>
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
    </div>
  );
}

function Stat({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: React.ReactNode;
}) {
  return (
    <div>
      <dt className="flex items-center gap-1.5 text-xs text-stone-500">
        {icon} {label}
      </dt>
      <dd className="mt-1 font-medium text-stone-900">{value}</dd>
    </div>
  );
}

function ClosedNote({ cancelled }: { cancelled: boolean }) {
  return (
    <p className="rounded-xl bg-stone-100 px-3.5 py-2.5 text-sm text-stone-700">
      {cancelled ? "This ride was cancelled." : "This ride has already left."}
    </p>
  );
}
